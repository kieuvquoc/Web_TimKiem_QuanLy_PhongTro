<?php

namespace App\Http\Controllers;

use App\Http\Requests\NguoiOPhongCreateRequest;
use App\Http\Requests\NguoiOPhongIndexRequest;
use App\Http\Requests\NguoiOPhongUpdateRequest;
use App\Models\NguoiOPhong;
use App\Models\NhaTro;
use App\Models\PhongTro;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NguoiOPhongController
{
    private function normalizeContact(?string $value): ?string
    {
        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }

    private function resolveCustomerId(?int $khachHangId, ?string $soDienThoai, ?string $email): ?int
    {
        if ($khachHangId) {
            return $khachHangId;
        }

        if (! $soDienThoai && ! $email) {
            return null;
        }

        $matchedUser = User::where('trang_thai', '!=', 'DA_XOA')
            ->where(function ($query) use ($soDienThoai, $email) {
                if ($soDienThoai) {
                    $query->orWhere('so_dien_thoai', $soDienThoai);
                }
                if ($email) {
                    $query->orWhereRaw('LOWER(email) = ?', [strtolower($email)]);
                }
            })
            ->first();

        return $matchedUser?->id;
    }

    private function syncRoomOccupancyStatus(PhongTro $phongTro): void
    {
        $currentTenantsCount = NguoiOPhong::where('phong_tro_id', $phongTro->id)
            ->where('trang_thai', 'DANG_O')
            ->count();

        $phongTro->update([
            'trang_thai' => $currentTenantsCount >= $phongTro->suc_chua_toi_da ? 'HET_PHONG' : 'CON_TRONG',
        ]);
    }

    public function index(NguoiOPhongIndexRequest $request): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::find($request->phong_tro_id);
        $nhaTro = NhaTro::find($phongTro->nha_tro_id);

        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xem thông tin người ở phòng này',
            ], 403);
        }

        $data = NguoiOPhong::where('phong_tro_id', $request->phong_tro_id)
            ->with('khachHang')
            ->orderByRaw("CASE WHEN trang_thai = 'DANG_O' THEN 0 ELSE 1 END")
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function create(NguoiOPhongCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::find($request->phong_tro_id);
        $nhaTro = NhaTro::find($phongTro->nha_tro_id);

        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $currentTenantsCount = NguoiOPhong::where('phong_tro_id', $request->phong_tro_id)
            ->where('trang_thai', 'DANG_O')
            ->count();

        if ($currentTenantsCount >= $phongTro->suc_chua_toi_da) {
            return response()->json([
                'status' => 0,
                'message' => 'Phòng trọ này đã đạt sức chứa tối đa',
            ], 400);
        }

        $soDienThoai = $this->normalizeContact($request->so_dien_thoai);
        $email = $this->normalizeContact($request->email);
        $khachHangId = $this->resolveCustomerId($request->khach_hang_id, $soDienThoai, $email);

        $data = NguoiOPhong::create([
            'phong_tro_id' => $request->phong_tro_id,
            'khach_hang_id' => $khachHangId,
            'ho_ten' => $request->ho_ten,
            'so_dien_thoai' => $soDienThoai,
            'email' => $email,
            'gioi_tinh' => $request->gioi_tinh,
            'ngay_vao' => $request->ngay_vao,
            'trang_thai' => 'DANG_O',
        ]);

        $this->syncRoomOccupancyStatus($phongTro);

        return response()->json([
            'status' => 1,
            'data' => $data,
            'message' => 'Thêm người ở vào phòng thành công',
        ], 200);
    }

    public function update(NguoiOPhongUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $nguoiOPhong = NguoiOPhong::find($request->id);
        $phongTro = PhongTro::find($nguoiOPhong->phong_tro_id);
        $nhaTro = NhaTro::find($phongTro->nha_tro_id);

        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền cập nhật thông tin người ở phòng này',
            ], 403);
        }

        $soDienThoai = $this->normalizeContact($request->so_dien_thoai);
        $email = $this->normalizeContact($request->email);
        $khachHangId = $this->resolveCustomerId($nguoiOPhong->khach_hang_id, $soDienThoai, $email);
        $ngayRoi = $request->trang_thai === 'DA_ROI'
            ? ($request->ngay_roi ?: now()->toDateString())
            : $request->ngay_roi;

        $nguoiOPhong->update([
            'khach_hang_id' => $khachHangId,
            'ho_ten' => $request->ho_ten,
            'so_dien_thoai' => $soDienThoai,
            'email' => $email,
            'gioi_tinh' => $request->gioi_tinh,
            'ngay_vao' => $request->ngay_vao,
            'ngay_roi' => $ngayRoi,
            'trang_thai' => $request->trang_thai,
        ]);

        $this->syncRoomOccupancyStatus($phongTro);

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật thông tin thành công',
            'data' => $nguoiOPhong,
        ], 200);
    }

    public function delete(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $nguoiOPhong = NguoiOPhong::find($id);

        if (! $nguoiOPhong) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy thông tin người ở',
            ], 404);
        }

        $phongTro = PhongTro::find($nguoiOPhong->phong_tro_id);
        $nhaTro = NhaTro::find($phongTro->nha_tro_id);

        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $nguoiOPhong->delete();
        $this->syncRoomOccupancyStatus($phongTro);

        return response()->json([
            'status' => 1,
            'message' => 'Xóa thông tin người ở thành công',
        ], 200);
    }
}
