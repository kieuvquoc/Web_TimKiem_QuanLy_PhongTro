<?php

namespace Tests\Feature;

use App\Models\LichHenXemPhong;
use App\Models\NguoiOPhong;
use App\Models\NhaTro;
use App\Models\PhongTro;
use App\Models\PhuongXa;
use App\Models\QuanHuyen;
use App\Models\TinDang;
use App\Models\TinhThanh;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AppointmentReportFlowTest extends TestCase
{
    use RefreshDatabase;

    private function seedUsersAndListing(): array
    {
        TinhThanh::create(['id' => '48', 'ten_tinh' => 'Đà Nẵng']);
        QuanHuyen::create(['id' => '490', 'tinh_thanh_id' => '48', 'ten_quan' => 'Liên Chiểu']);
        PhuongXa::create(['id' => '20194', 'quan_huyen_id' => '490', 'ten_xa' => 'Hòa Khánh Bắc']);

        $landlord = User::create([
            'ho_ten' => 'Chủ Trọ A',
            'email' => 'chutro@example.com',
            'so_dien_thoai' => '0901111111',
            'password' => bcrypt('password'),
            'vai_tro' => 'CHU_TRO',
            'trang_thai' => 'HOAT_DONG',
        ]);

        $customer = User::create([
            'ho_ten' => 'Khách Thuê B',
            'email' => 'khachthue@example.com',
            'so_dien_thoai' => '0902222222',
            'password' => bcrypt('password'),
            'vai_tro' => 'KHACH_HANG',
            'trang_thai' => 'HOAT_DONG',
        ]);

        $admin = User::create([
            'ho_ten' => 'Admin C',
            'email' => 'admin@example.com',
            'so_dien_thoai' => '0903333333',
            'password' => bcrypt('password'),
            'vai_tro' => 'ADMIN',
            'trang_thai' => 'HOAT_DONG',
        ]);

        $tinDang = TinDang::create([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Phòng trọ test',
            'mo_ta' => 'Mô tả phòng trọ',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2000000,
            'trang_thai' => 'HIEN_THI',
        ]);

        return [$landlord, $customer, $admin, $tinDang];
    }

    public function test_customer_can_only_book_at_least_one_minute_ahead_and_time_is_serialized_in_utc(): void
    {
        [, $customer, , $tinDang] = $this->seedUsersAndListing();
        $this->travelTo(now()->setDate(2026, 12, 15)->setTime(10, 0, 0));
        Sanctum::actingAs($customer);

        $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => '2026-12-15 10:00:59',
        ])->assertStatus(422)
            ->assertJsonValidationErrors('thoi_gian_hen');

        $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => '2026-12-15 10:01:00',
        ])->assertStatus(200)
            ->assertJsonPath('data.thoi_gian_hen', '2026-12-15T03:01:00.000000Z');
    }

    public function test_landlord_cannot_mark_completed_or_no_show_before_appointment_time(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();

        $lichHen = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addHours(3),
            'trang_thai' => 'DA_CHAP_NHAN',
        ]);

        Sanctum::actingAs($landlord);

        $this->postJson('/api/lich-hen-xem-phong/update-status', [
            'id' => $lichHen->id,
            'trang_thai' => 'DA_HOAN_THANH',
        ])->assertStatus(400);

        $this->postJson('/api/lich-hen-xem-phong/update-status', [
            'id' => $lichHen->id,
            'trang_thai' => 'KHONG_DEN',
        ])->assertStatus(400);
    }

    public function test_landlord_can_confirm_a_valid_pending_appointment(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();

        $lichHen = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addHour(),
            'trang_thai' => 'CHO_XAC_NHAN',
        ]);

        Mail::fake();
        Sanctum::actingAs($landlord);

        $this->postJson('/api/lich-hen-xem-phong/update-status', [
            'id' => $lichHen->id,
            'trang_thai' => 'DA_CHAP_NHAN',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'DA_CHAP_NHAN');

        $this->assertSame('DA_CHAP_NHAN', $lichHen->fresh()->trang_thai);
    }

    public function test_booking_a_room_listing_links_the_appointment_to_the_available_room(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();
        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Hoa Mai',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);
        $phongTro = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);

        Mail::fake();
        Sanctum::actingAs($customer);

        $response = $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addHour()->toDateTimeString(),
        ])->assertOk();

        $this->assertSame($phongTro->id, $response->json('data.phong_tro_id'));

        Sanctum::actingAs($landlord);
        $this->getJson('/api/lich-hen-xem-phong')
            ->assertOk()
            ->assertJsonPath('data.0.tin_dang.phong_tros.0.id', $phongTro->id);
    }

    public function test_booking_without_a_room_link_keeps_the_appointment_room_id_null(): void
    {
        [, $customer, , $tinDang] = $this->seedUsersAndListing();
        Sanctum::actingAs($customer);

        $response = $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addHour()->toDateTimeString(),
        ])->assertOk();

        $this->assertNull($response->json('data.phong_tro_id'));
    }

    public function test_booking_must_specify_a_room_when_a_listing_has_multiple_rooms(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();
        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Hoa Mai',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);
        $firstRoom = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);
        $secondRoom = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 102',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);

        Sanctum::actingAs($customer);

        $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addHour()->toDateTimeString(),
        ])->assertStatus(409)
            ->assertJsonPath('message', 'Tin đăng liên kết nhiều phòng; vui lòng chọn chính xác phòng cần xem.');

        $response = $this->postJson('/api/lich-hen-xem-phong', [
            'tin_dang_id' => $tinDang->id,
            'phong_tro_id' => $secondRoom->id,
            'thoi_gian_hen' => now()->addHours(2)->toDateTimeString(),
        ])->assertOk();

        $this->assertSame($secondRoom->id, $response->json('data.phong_tro_id'));
        $this->assertDatabaseMissing('lich_hen_xem_phong', [
            'tin_dang_id' => $tinDang->id,
            'phong_tro_id' => $firstRoom->id,
        ]);
    }

    public function test_customer_can_report_after_appointment_completed_without_dang_o_and_cannot_duplicate(): void
    {
        [$landlord, $customer, $admin, $tinDang] = $this->seedUsersAndListing();

        $lichHen = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->subHour(),
            'trang_thai' => 'DA_CHAP_NHAN',
        ]);
        LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->addDay(),
            'trang_thai' => 'CHO_XAC_NHAN',
        ]);

        Sanctum::actingAs($landlord);
        $this->postJson('/api/lich-hen-xem-phong/update-status', [
            'id' => $lichHen->id,
            'trang_thai' => 'DA_HOAN_THANH',
        ])->assertStatus(200);

        Sanctum::actingAs($customer);
        $createRes = $this->postJson('/api/bao-cao-vi-pham', [
            'lich_hen_id' => $lichHen->id,
            'tin_dang_id' => $tinDang->id,
            'ly_do' => 'SAI_GIA',
            'mo_ta' => 'Giá thực tế cao hơn tin đăng.',
        ]);

        $createRes->assertStatus(200)->assertJson(['status' => 1]);
        $reportId = $createRes->json('data.id');

        // Duplicate report on same appointment should be rejected
        $this->postJson('/api/bao-cao-vi-pham', [
            'lich_hen_id' => $lichHen->id,
            'tin_dang_id' => $tinDang->id,
            'ly_do' => 'SAI_GIA',
            'mo_ta' => 'Gửi lại lần 2.',
        ])->assertStatus(409);

        // Admin resolves report and hides listing
        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/bao-cao-vi-pham/update-status', [
            'id' => $reportId,
            'trang_thai' => 'DA_XU_LY',
            'ghi_chu_admin' => 'Đã xác minh sai giá',
            'an_tin_dang' => true,
        ])->assertStatus(200);

        $this->assertEquals('AN_HIEN_THI', $tinDang->fresh()->trang_thai);
        $this->assertDatabaseHas('thong_bao', [
            'user_id' => $customer->id,
            'loai_thong_bao' => 'LICH_HEN',
        ]);
    }

    public function test_customer_cannot_report_when_marked_no_show_but_can_submit_support_ticket(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();

        $lichHen = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->subHours(2),
            'trang_thai' => 'DA_CHAP_NHAN',
        ]);

        Sanctum::actingAs($landlord);
        $this->postJson('/api/lich-hen-xem-phong/update-status', [
            'id' => $lichHen->id,
            'trang_thai' => 'KHONG_DEN',
        ])->assertStatus(200);

        Sanctum::actingAs($customer);
        $this->postJson('/api/bao-cao-vi-pham', [
            'lich_hen_id' => $lichHen->id,
            'tin_dang_id' => $tinDang->id,
            'ly_do' => 'LUA_DAO',
            'mo_ta' => 'Bị đánh dấu không đến.',
        ])->assertStatus(403);

        $this->postJson('/api/phieu-ho-tro', [
            'tieu_de' => 'Khiếu nại lịch hẹn #'.$lichHen->id,
            'noi_dung' => 'Tôi có đến nhưng chủ trọ không ra mở cửa và đánh dấu tôi không đến.',
        ])->assertStatus(200)->assertJson(['status' => 1]);
    }

    public function test_customer_can_report_no_response_after_24_hours_from_approved_appointment(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();

        $lichHen = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $tinDang->id,
            'thoi_gian_hen' => now()->subHours(25),
            'trang_thai' => 'DA_CHAP_NHAN',
        ]);

        Sanctum::actingAs($customer);
        $this->postJson('/api/bao-cao-vi-pham', [
            'lich_hen_id' => $lichHen->id,
            'tin_dang_id' => $tinDang->id,
            'ly_do' => 'CHU_TRO_BOM_HEN',
            'mo_ta' => 'Tới nơi gọi điện nhiều lần không liên lạc được và chủ trọ không phản hồi sau 24h.',
        ])->assertStatus(200)->assertJson(['status' => 1]);
    }

    public function test_customer_can_review_only_after_status_becomes_da_roi_and_sees_room_and_house(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();

        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Hoa Mai',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);

        $phongTro = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 202',
            'gia_thue' => 2000000,
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 2,
        ]);

        $tenant = NguoiOPhong::create([
            'phong_tro_id' => $phongTro->id,
            'khach_hang_id' => $customer->id,
            'ho_ten' => $customer->ho_ten,
            'so_dien_thoai' => $customer->so_dien_thoai,
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
            'trang_thai' => 'DANG_O',
        ]);

        Sanctum::actingAs($customer);
        // While DANG_O, eligible-listings should be empty and creating a review is forbidden
        $this->getJson('/api/danh-gia/eligible-listings')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        $this->postJson('/api/danh-gia', [
            'tin_dang_id' => $tinDang->id,
            'so_sao' => 5,
            'binh_luan' => 'Phòng sạch đẹp.',
        ])->assertStatus(403);

        // Landlord updates status to DA_ROI
        Sanctum::actingAs($landlord);
        $this->putJson('/api/nguoi-o-phong', [
            'id' => $tenant->id,
            'ho_ten' => $tenant->ho_ten,
            'so_dien_thoai' => $tenant->so_dien_thoai,
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
            'ngay_roi' => '2026-06-01',
            'trang_thai' => 'DA_ROI',
        ])->assertStatus(200);

        Sanctum::actingAs($customer);
        $eligibleRes = $this->getJson('/api/danh-gia/eligible-listings');
        $eligibleRes->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.stayed_rooms.0.ten_phong', 'Phòng 202')
            ->assertJsonPath('data.0.stayed_rooms.0.ten_nha_tro', 'Nhà trọ Hoa Mai')
            ->assertJsonPath('data.0.da_danh_gia', false);

        $this->postJson('/api/danh-gia', [
            'tin_dang_id' => $tinDang->id,
            'so_sao' => 5,
            'binh_luan' => 'Chủ trọ nhiệt tình, phòng sạch sẽ.',
        ])->assertStatus(200)->assertJson(['status' => 1]);
    }

    public function test_review_eligibility_is_limited_to_the_room_the_customer_left(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();
        $otherTinDang = TinDang::create([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Tin phòng khác',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2500000,
            'trang_thai' => 'HIEN_THI',
        ]);

        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Hoa Mai',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);

        $stayedRoom = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);
        PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $otherTinDang->id,
            'ten_phong' => 'Phòng 102',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);

        NguoiOPhong::create([
            'phong_tro_id' => $stayedRoom->id,
            'khach_hang_id' => $customer->id,
            'ho_ten' => $customer->ho_ten,
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
            'ngay_roi' => '2026-06-01',
            'trang_thai' => 'DA_ROI',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/danh-gia/eligible-listings')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $tinDang->id);

        $this->postJson('/api/danh-gia', [
            'tin_dang_id' => $otherTinDang->id,
            'so_sao' => 5,
            'binh_luan' => 'Không ở phòng này.',
        ])->assertForbidden();
    }

    public function test_adding_a_tenant_to_a_full_room_uses_valid_room_and_listing_statuses(): void
    {
        [$landlord, $customer, , $tinDang] = $this->seedUsersAndListing();
        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Hoa Mai',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);
        $phongTro = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);

        Sanctum::actingAs($landlord);

        $this->postJson('/api/nguoi-o-phong', [
            'phong_tro_id' => $phongTro->id,
            'khach_hang_id' => $customer->id,
            'ho_ten' => $customer->ho_ten,
            'so_dien_thoai' => $customer->so_dien_thoai,
            'email' => $customer->email,
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
        ])->assertOk();

        $this->assertSame('HET_PHONG', $phongTro->fresh()->trang_thai);
        $this->assertSame('AN_HIEN_THI', $tinDang->fresh()->trang_thai);

        $this->putJson('/api/phong-tro', [
            'id' => $phongTro->id,
            'ten_phong' => 'Phòng 101',
            'gia_thue' => 2000000,
            'dien_tich' => 20,
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
            'gioi_tinh_duoc_thue' => 'KHONG_GIOI_HAN',
            'tinh_trang_noi_that' => 'TRONG',
        ])->assertOk();

        $this->assertSame('HET_PHONG', $phongTro->fresh()->trang_thai);
    }

    public function test_unregistered_tenant_with_contact_can_review_after_registering_and_leaving_but_without_contact_cannot(): void
    {
        [$landlord, , , $tinDang] = $this->seedUsersAndListing();

        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ Bình Minh',
            'dia_chi_chi_tiet' => '456 Tôn Đức Thắng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);

        $phongTro = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $tinDang->id,
            'ten_phong' => 'Phòng 301',
            'gia_thue' => 2500000,
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 3,
        ]);

        Sanctum::actingAs($landlord);

        // 1. Landlord adds tenant A WITHOUT phone/email (manual offline tenant)
        $noContactRes = $this->postJson('/api/nguoi-o-phong', [
            'phong_tro_id' => $phongTro->id,
            'ho_ten' => 'Khách Vãng Lai',
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
        ]);
        $noContactRes->assertStatus(200);
        $noContactId = $noContactRes->json('data.id');

        // 2. Landlord adds tenant B WITH email before tenant B has an account
        $withContactRes = $this->postJson('/api/nguoi-o-phong', [
            'phong_tro_id' => $phongTro->id,
            'ho_ten' => 'Khách Sắp Đăng Ký',
            'email' => 'newcustomer@example.com',
            'gioi_tinh' => 'NU',
            'ngay_vao' => '2026-02-01',
        ]);
        $withContactRes->assertStatus(200);
        $withContactId = $withContactRes->json('data.id');

        // Landlord marks both as DA_ROI
        $this->putJson('/api/nguoi-o-phong', [
            'id' => $noContactId,
            'ho_ten' => 'Khách Vãng Lai',
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
            'trang_thai' => 'DA_ROI',
        ])->assertStatus(200);

        $this->putJson('/api/nguoi-o-phong', [
            'id' => $withContactId,
            'ho_ten' => 'Khách Sắp Đăng Ký',
            'email' => 'newcustomer@example.com',
            'gioi_tinh' => 'NU',
            'ngay_vao' => '2026-02-01',
            'trang_thai' => 'DA_ROI',
        ])->assertStatus(200);

        // 3. Another user without matching phone/email cannot review the no-contact record
        $otherUser = User::create([
            'ho_ten' => 'Khách Khác',
            'email' => 'other@example.com',
            'so_dien_thoai' => '0987654321',
            'password' => bcrypt('password'),
            'vai_tro' => 'KHACH_HANG',
            'trang_thai' => 'HOAT_DONG',
        ]);
        Sanctum::actingAs($otherUser);
        $this->getJson('/api/danh-gia/eligible-listings')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        // 4. Customer B later registers an account using that email and can now see & review
        $newCustomer = User::create([
            'ho_ten' => 'Khách Sắp Đăng Ký',
            'email' => 'newcustomer@example.com',
            'so_dien_thoai' => '0912345678',
            'password' => bcrypt('password'),
            'vai_tro' => 'KHACH_HANG',
            'trang_thai' => 'HOAT_DONG',
        ]);
        Sanctum::actingAs($newCustomer);
        $this->getJson('/api/danh-gia/eligible-listings')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.stayed_rooms.0.ten_phong', 'Phòng 301')
            ->assertJsonPath('data.0.stayed_rooms.0.ten_nha_tro', 'Nhà trọ Bình Minh');

        $this->postJson('/api/danh-gia', [
            'tin_dang_id' => $tinDang->id,
            'so_sao' => 4,
            'binh_luan' => 'Ở ổn, đúng mô tả.',
        ])->assertStatus(200)->assertJson(['status' => 1]);
    }
}
