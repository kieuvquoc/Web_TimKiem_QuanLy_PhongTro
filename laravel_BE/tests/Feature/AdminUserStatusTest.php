<?php

namespace Tests\Feature;

use App\Models\BaoCaoViPham;
use App\Models\DanhGia;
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
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserStatusTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_lock_and_unlock_a_landlord_and_restore_its_listings_for_review(): void
    {
        $this->seedLocation();
        $admin = $this->createUser('ADMIN', 'HOAT_DONG', 'admin@example.com');
        $landlord = $this->createUser('CHU_TRO', 'CHO_XAC_THUC', 'landlord@example.com');
        $customer = $this->createUser('KHACH_HANG', 'HOAT_DONG', 'customer@example.com');

        $listing = TinDang::create([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Tin đang hiển thị',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2000000,
            'trang_thai' => 'HIEN_THI',
        ]);
        $hiddenListing = TinDang::create([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Tin chủ trọ đã ẩn',
            'dia_chi_chi_tiet' => '456 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2000000,
            'trang_thai' => 'AN_HIEN_THI',
        ]);
        $appointment = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $listing->id,
            'thoi_gian_hen' => now()->addDay(),
            'trang_thai' => 'CHO_XAC_NHAN',
        ]);
        $pastAppointment = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $listing->id,
            'thoi_gian_hen' => now()->subDay(),
            'trang_thai' => 'DA_CHAP_NHAN',
        ]);
        $completedAppointment = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $listing->id,
            'thoi_gian_hen' => now()->addDays(2),
            'trang_thai' => 'DA_HOAN_THANH',
        ]);
        $oldToken = $landlord->createToken('landlord-session')->plainTextToken;

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/user/{$landlord->id}/lock-impact")
            ->assertOk()
            ->assertJsonPath('data.lich_hen_se_huy', 1);

        $this->postJson("/api/admin/user/{$landlord->id}/change-status", [
            'trang_thai' => 'BI_KHOA',
            'ly_do_khoa' => 'Vi phạm quy định.',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'BI_KHOA');

        $this->assertSame('AN_HIEN_THI', $listing->fresh()->trang_thai);
        $this->assertTrue($listing->fresh()->bi_khoa_do_chu_tro);
        $this->assertSame('DA_HUY', $appointment->fresh()->trang_thai);
        $this->assertSame('DA_CHAP_NHAN', $pastAppointment->fresh()->trang_thai);
        $this->assertSame('DA_HOAN_THANH', $completedAppointment->fresh()->trang_thai);
        $this->assertSame('AN_HIEN_THI', $hiddenListing->fresh()->trang_thai);
        $this->assertFalse($hiddenListing->fresh()->bi_khoa_do_chu_tro);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $landlord->id]);
        $this->assertDatabaseHas('user_status_history', [
            'user_id' => $landlord->id,
            'trang_thai_cu' => 'CHO_XAC_THUC',
            'trang_thai_moi' => 'BI_KHOA',
            'ly_do' => 'Vi phạm quy định.',
        ]);
        $this->assertDatabaseHas('thong_bao', [
            'user_id' => $customer->id,
            'loai_thong_bao' => 'LICH_HEN',
        ]);

        $this->postJson('/api/login', [
            'email' => $landlord->email,
            'mat_khau' => 'password',
        ])->assertForbidden()
            ->assertJsonPath('code', 'ACCOUNT_LOCKED')
            ->assertJsonPath('ly_do_khoa', 'Vi phạm quy định.');

        $this->app['auth']->forgetGuards();
        $this->withToken($oldToken)->getJson('/api/lich-hen-xem-phong')->assertUnauthorized();

        Sanctum::actingAs($admin);
        $this->postJson("/api/admin/user/{$landlord->id}/change-status", [
            'trang_thai' => 'HOAT_DONG',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'CHO_XAC_THUC');

        $this->assertSame('CHO_XU_LY', $listing->fresh()->trang_thai);
        $this->assertFalse($listing->fresh()->bi_khoa_do_chu_tro);
        $this->assertSame('AN_HIEN_THI', $hiddenListing->fresh()->trang_thai);
        $this->assertFalse($hiddenListing->fresh()->bi_khoa_do_chu_tro);
        $this->assertSame('DA_HUY', $appointment->fresh()->trang_thai);
        $this->assertSame('DA_CHAP_NHAN', $pastAppointment->fresh()->trang_thai);
        $this->assertDatabaseCount('user_status_history', 2);
        $this->assertDatabaseHas('user_status_history', [
            'user_id' => $landlord->id,
            'trang_thai_cu' => 'BI_KHOA',
            'trang_thai_moi' => 'CHO_XAC_THUC',
            'ly_do' => null,
        ]);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $landlord->id]);
        $this->postJson('/api/login', [
            'email' => $landlord->email,
            'mat_khau' => 'password',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'CHO_XAC_THUC');
    }

    public function test_admin_can_lock_and_unlock_a_customer_account(): void
    {
        $admin = $this->createUser('ADMIN', 'HOAT_DONG', 'admin@example.com');
        $landlord = $this->createUser('CHU_TRO', 'HOAT_DONG', 'landlord@example.com');
        $customer = $this->createUser('KHACH_HANG', 'HOAT_DONG', 'customer@example.com');
        $this->seedLocation();
        $listing = TinDang::create([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Tin phòng test',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2000000,
            'trang_thai' => 'HIEN_THI',
        ]);
        $appointment = LichHenXemPhong::create([
            'khach_hang_id' => $customer->id,
            'chu_tro_id' => $landlord->id,
            'tin_dang_id' => $listing->id,
            'thoi_gian_hen' => now()->subDay(),
            'trang_thai' => 'DA_HOAN_THANH',
        ]);
        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ test',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);
        $phongTro = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $listing->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 2,
        ]);
        $resident = NguoiOPhong::create([
            'phong_tro_id' => $phongTro->id,
            'khach_hang_id' => $customer->id,
            'ho_ten' => $customer->ho_ten,
            'gioi_tinh' => 'NAM',
            'ngay_vao' => '2026-01-01',
            'ngay_roi' => '2026-06-01',
            'trang_thai' => 'DA_ROI',
        ]);
        $review = DanhGia::create([
            'khach_hang_id' => $customer->id,
            'tin_dang_id' => $listing->id,
            'so_sao' => 5,
            'binh_luan' => 'Đánh giá được giữ lại.',
        ]);
        $report = BaoCaoViPham::create([
            'nguoi_bao_cao_id' => $customer->id,
            'tin_dang_id' => $listing->id,
            'lich_hen_id' => $appointment->id,
            'ly_do' => 'SAI_GIA',
            'mo_ta' => 'Báo cáo được giữ lại.',
        ]);
        $oldToken = $customer->createToken('customer-session')->plainTextToken;
        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/user/{$customer->id}/change-status", [
            'trang_thai' => 'BI_KHOA',
            'ly_do_khoa' => 'Vi phạm quy định.',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'BI_KHOA');

        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $customer->id]);
        $this->assertSame('DA_HOAN_THANH', $appointment->fresh()->trang_thai);
        $this->assertDatabaseHas('nguoi_o_phong', ['id' => $resident->id, 'trang_thai' => 'DA_ROI']);
        $this->assertDatabaseHas('danh_gia', ['id' => $review->id]);
        $this->assertDatabaseHas('bao_cao_vi_pham', ['id' => $report->id]);

        Sanctum::actingAs($customer->fresh());
        $this->postJson('/api/danh-gia', [])->assertForbidden()
            ->assertJsonPath('code', 'ACCOUNT_LOCKED');

        $this->postJson('/api/login', [
            'email' => $customer->email,
            'mat_khau' => 'password',
        ])->assertForbidden()
            ->assertJsonPath('code', 'ACCOUNT_LOCKED')
            ->assertJsonPath('ly_do_khoa', 'Vi phạm quy định.');

        $this->app['auth']->forgetGuards();
        $this->withToken($oldToken)->getJson('/api/danh-gia/my-reviews')->assertUnauthorized();

        Sanctum::actingAs($admin);
        $this->postJson("/api/admin/user/{$customer->id}/change-status", [
            'trang_thai' => 'HOAT_DONG',
        ])->assertOk()
            ->assertJsonPath('data.trang_thai', 'HOAT_DONG');
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $customer->id]);
        $this->assertDatabaseHas('user_status_history', [
            'user_id' => $customer->id,
            'trang_thai_cu' => 'BI_KHOA',
            'trang_thai_moi' => 'HOAT_DONG',
        ]);
    }

    private function createUser(string $role, string $status, string $email): User
    {
        return User::create([
            'ho_ten' => 'Test '.$role,
            'email' => $email,
            'so_dien_thoai' => fake()->unique()->numerify('09########'),
            'password' => bcrypt('password'),
            'vai_tro' => $role,
            'trang_thai' => $status,
        ]);
    }

    private function seedLocation(): void
    {
        TinhThanh::create(['id' => '48', 'ten_tinh' => 'Đà Nẵng']);
        QuanHuyen::create(['id' => '490', 'tinh_thanh_id' => '48', 'ten_quan' => 'Liên Chiểu']);
        PhuongXa::create(['id' => '20194', 'quan_huyen_id' => '490', 'ten_xa' => 'Hòa Khánh Bắc']);
    }
}
