<?php

namespace Tests\Feature;

use App\Models\NhaTro;
use App\Models\PhongTro;
use App\Models\PhuongXa;
use App\Models\QuanHuyen;
use App\Models\TinhThanh;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TinDangRequiresRoomTest extends TestCase
{
    use RefreshDatabase;

    public function test_landlord_cannot_create_a_listing_without_a_room(): void
    {
        $landlord = $this->createUser('landlord@example.com');
        $this->seedLocation();
        Sanctum::actingAs($landlord);

        $this->postJson('/api/tin-dang', $this->listingPayload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('phong_tro_id');

        $this->assertDatabaseCount('tin_dang', 0);
    }

    public function test_landlord_cannot_create_a_listing_for_another_landlords_room(): void
    {
        $landlord = $this->createUser('landlord@example.com');
        $roomOwner = $this->createUser('room-owner@example.com');
        $this->seedLocation();
        $house = $this->createHouse($roomOwner);
        $room = PhongTro::create([
            'nha_tro_id' => $house->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 2,
        ]);
        Sanctum::actingAs($landlord);

        $this->postJson('/api/tin-dang', $this->listingPayload([
            'phong_tro_id' => $room->id,
        ]))->assertForbidden();

        $this->assertDatabaseCount('tin_dang', 0);
    }

    public function test_landlord_can_create_a_listing_for_their_own_room(): void
    {
        $landlord = $this->createUser('landlord@example.com');
        $this->seedLocation();
        $house = $this->createHouse($landlord);
        $room = PhongTro::create([
            'nha_tro_id' => $house->id,
            'ten_phong' => 'Phòng 101',
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => 2,
        ]);
        Sanctum::actingAs($landlord);

        $response = $this->postJson('/api/tin-dang', $this->listingPayload([
            'phong_tro_id' => $room->id,
        ]))->assertOk()
            ->assertJsonPath('status', 1);

        $this->assertSame(
            $response->json('data.id'),
            $room->fresh()->tin_dang_id
        );
    }

    private function createUser(string $email): User
    {
        return User::create([
            'ho_ten' => 'Chủ trọ test',
            'email' => $email,
            'so_dien_thoai' => fake()->unique()->numerify('09########'),
            'password' => bcrypt('password'),
            'vai_tro' => 'CHU_TRO',
            'trang_thai' => 'HOAT_DONG',
        ]);
    }

    private function createHouse(User $landlord): NhaTro
    {
        return NhaTro::create([
            'chu_tro_id' => $landlord->id,
            'ten_nha_tro' => 'Nhà trọ test',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
        ]);
    }

    private function listingPayload(array $overrides = []): array
    {
        return array_merge([
            'tieu_de' => 'Cho thuê phòng test',
            'dia_chi_chi_tiet' => '123 Nguyễn Lương Bằng',
            'phuong_xa_id' => '20194',
            'quan_huyen_id' => '490',
            'tinh_thanh_id' => '48',
            'gia_thue_min' => 2000000,
            'loai_phong' => 'PHONG_TRO',
            'tinh_trang_noi_that' => 'TRONG',
        ], $overrides);
    }

    private function seedLocation(): void
    {
        TinhThanh::create(['id' => '48', 'ten_tinh' => 'Đà Nẵng']);
        QuanHuyen::create(['id' => '490', 'tinh_thanh_id' => '48', 'ten_quan' => 'Liên Chiểu']);
        PhuongXa::create(['id' => '20194', 'quan_huyen_id' => '490', 'ten_xa' => 'Hòa Khánh Bắc']);
    }
}
