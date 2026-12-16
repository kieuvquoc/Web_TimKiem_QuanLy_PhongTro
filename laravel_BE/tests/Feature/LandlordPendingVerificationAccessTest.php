<?php

namespace Tests\Feature;

use App\Models\NhaTro;
use App\Models\PhongTro;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LandlordPendingVerificationAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_landlord_waiting_for_identity_verification_can_use_authenticated_features(): void
    {
        $landlord = $this->createUser('CHU_TRO', 'CHO_XAC_THUC');
        Sanctum::actingAs($landlord);

        $this->postJson('/api/tin-dang/my-listings')
            ->assertOk()
            ->assertJsonPath('status', 1)
            ->assertJsonPath('data', []);
    }

    public function test_public_listings_remain_visible_while_landlord_waits_for_identity_verification(): void
    {
        $landlord = $this->createUser('CHU_TRO', 'CHO_XAC_THUC');

        DB::table('tinh_thanh')->insert(['id' => '01', 'ten_tinh' => 'Tỉnh test']);
        DB::table('quan_huyen')->insert(['id' => '01', 'tinh_thanh_id' => '01', 'ten_quan' => 'Quận test']);
        DB::table('phuong_xa')->insert(['id' => '01', 'quan_huyen_id' => '01', 'ten_xa' => 'Phường test']);
        $listingId = DB::table('tin_dang')->insertGetId([
            'chu_tro_id' => $landlord->id,
            'tieu_de' => 'Tin đang hiển thị',
            'dia_chi_chi_tiet' => 'Địa chỉ test',
            'phuong_xa_id' => '01',
            'quan_huyen_id' => '01',
            'tinh_thanh_id' => '01',
            'gia_thue_min' => 1000000,
            'trang_thai' => 'HIEN_THI',
        ]);
        $nhaTro = NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ test',
            'dia_chi_chi_tiet' => 'Địa chỉ test',
            'phuong_xa_id' => '01',
            'quan_huyen_id' => '01',
            'tinh_thanh_id' => '01',
        ]);
        $room = PhongTro::create([
            'nha_tro_id' => $nhaTro->id,
            'tin_dang_id' => $listingId,
            'ten_phong' => 'Phòng test',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 1,
        ]);

        $this->getJson('/api/tin-dang')
            ->assertOk()
            ->assertJsonPath('data.data.0.id', $listingId)
            ->assertJsonPath('data.data.0.phong_tros.0.id', $room->id);
    }

    public function test_locked_landlord_is_still_denied_access(): void
    {
        $landlord = $this->createUser('CHU_TRO', 'BI_KHOA');
        Sanctum::actingAs($landlord);

        $this->postJson('/api/tin-dang/my-listings')
            ->assertForbidden()
            ->assertJsonPath('code', 'ACCOUNT_LOCKED');
    }

    private function createUser(string $role, string $status): User
    {
        return User::create([
            'ho_ten' => 'Test User',
            'email' => fake()->unique()->safeEmail(),
            'so_dien_thoai' => fake()->unique()->numerify('09########'),
            'password' => bcrypt('password'),
            'vai_tro' => $role,
            'trang_thai' => $status,
        ]);
    }
}
