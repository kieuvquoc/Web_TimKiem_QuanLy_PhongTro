<?php

namespace App\Http\Controllers;

use App\Http\Requests\PhongTroCreateRequest;
use App\Http\Requests\PhongTroIndexRequest;
use App\Http\Requests\PhongTroUpdateRequest;
use App\Models\LichHenXemPhong;
use App\Models\NguoiOPhong;
use App\Models\NhaTro;
use App\Models\PhongTro;
use App\Models\ThongBao;
use App\Models\TinDang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PhongTroController
{
    public function index(PhongTroIndexRequest $request): JsonResponse
    {
        $user = $request->user();
        $nhaTro = NhaTro::find($request->nha_tro_id);
        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xem danh sách phòng trọ của nhà trọ này',
            ], 403);
        }

        $data = PhongTro::where('nha_tro_id', $request->nha_tro_id)->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function create(PhongTroCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        $nhaTro = NhaTro::find($request->nha_tro_id);
        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thêm phòng vào nhà trọ này',
            ], 403);
        }

        $data = PhongTro::create([
            'nha_tro_id' => $request->nha_tro_id,
            'ten_phong' => $request->ten_phong,
            'gia_thue' => $request->gia_thue,
            'dien_tich' => $request->dien_tich,
            'trang_thai' => 'CON_TRONG',
            'suc_chua_toi_da' => $request->suc_chua_toi_da,
            'gioi_tinh_duoc_thue' => $request->gioi_tinh_duoc_thue,
            'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
            'ghi_chu' => $request->ghi_chu,
            'anh_dai_dien' => $request->anh_dai_dien,
            'tien_ich_ids' => $request->tien_ich_ids,
        ]);

        return response()->json([
            'status' => 1,
            'data' => $data,
            'message' => 'Thêm phòng trọ thành công',
        ], 200);
    }

    public function update(PhongTroUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::find($request->id);
        $nhaTro = NhaTro::find($phongTro->nha_tro_id);

        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền cập nhật phòng trọ này',
            ], 403);
        }

        $currentTenantsCount = NguoiOPhong::where('phong_tro_id', $phongTro->id)
            ->whereIn('trang_thai', ['DANG_O', 'BAO_TRA_PHONG'])
            ->count();

        if ((int) $request->suc_chua_toi_da < $currentTenantsCount) {
            return response()->json([
                'status' => 0,
                'message' => "Số lượng người tối đa ({$request->suc_chua_toi_da}) không được thấp hơn số người đang ở hiện tại ({$currentTenantsCount}).",
            ], 400);
        }

        $isFull = $currentTenantsCount >= (int) $request->suc_chua_toi_da;

        $phongTro->update([
            'ten_phong' => $request->ten_phong,
            'gia_thue' => $request->gia_thue,
            'dien_tich' => $request->dien_tich,
            'trang_thai' => $isFull ? 'HET_PHONG' : $request->trang_thai,
            'suc_chua_toi_da' => $request->suc_chua_toi_da,
            'gioi_tinh_duoc_thue' => $request->gioi_tinh_duoc_thue,
            'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
            'ghi_chu' => $request->ghi_chu,
            'anh_dai_dien' => $request->anh_dai_dien,
            'tien_ich_ids' => $request->tien_ich_ids,
        ]);

        // Nếu phòng trọ đã được đăng tin, đồng bộ thông tin sang TinDang
        if ($phongTro->tin_dang_id) {
            $tinDang = TinDang::find($phongTro->tin_dang_id);
            if ($tinDang) {
                $tinDangData = [
                    'gia_thue_min' => $request->gia_thue,
                    'dien_tich_min' => $request->dien_tich,
                    'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
                    'trang_thai' => $isFull ? 'AN_HIEN_THI' : 'CHO_XU_LY',
                ];
                if ($request->filled('anh_dai_dien')) {
                    $tinDangData['anh_dai_dien'] = $request->anh_dai_dien;
                }
                $tinDang->update($tinDangData);

                if ($request->has('tien_ich_ids')) {
                    $tinDang->tienIchs()->sync(array_map('intval', $request->tien_ich_ids ?? []));
                }

                $pendingAppointments = LichHenXemPhong::where('tin_dang_id', $tinDang->id)
                    ->whereIn('trang_thai', ['CHO_XAC_NHAN', 'DA_CHAP_NHAN'])
                    ->get();

                foreach ($pendingAppointments as $appt) {
                    if ($isFull) {
                        $appt->update([
                            'trang_thai' => 'TU_CHOI',
                            'ly_do_tu_choi' => 'Phòng đã đủ số lượng người ở',
                        ]);
                    }
                    if ($appt->khach_hang_id) {
                        ThongBao::create([
                            'user_id' => $appt->khach_hang_id,
                            'tieu_de' => $isFull ? 'Lịch hẹn đã bị hủy do phòng đủ người' : 'Phòng trọ đã cập nhật thông tin',
                            'noi_dung' => $isFull
                                ? "Phòng trọ [{$tinDang->id}] {$tinDang->tieu_de} đã đủ số lượng người ở. Lịch hẹn #{$appt->id} của bạn đã được hủy."
                                : "Phòng trọ [{$tinDang->id}] {$tinDang->tieu_de} vừa cập nhật thông tin và đang chờ quản trị viên duyệt lại.",
                            'loai_thong_bao' => 'LICH_HEN',
                            'da_doc' => 0,
                        ]);
                    }
                }
            }
        }

        return response()->json([
            'status' => 1,
            'message' => $phongTro->tin_dang_id
                ? 'Cập nhật phòng trọ thành công. Tin đăng liên kết đã chuyển sang trạng thái chờ duyệt lại.'
                : 'Cập nhật phòng trọ thành công',
            'data' => $phongTro,
        ], 200);
    }

    public function delete(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::find($id);

        if (! $phongTro) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy phòng trọ',
            ], 404);
        }

        $nhaTro = NhaTro::find($phongTro->nha_tro_id);
        if ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xóa phòng trọ này',
            ], 403);
        }

        if ($phongTro->nguoiOPhongs()->where('trang_thai', 'DANG_O')->count() > 0) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể xóa phòng trọ này vì đang có khách hàng ở trong phòng',
            ], 400);
        }

        $phongTro->delete();

        return response()->json([
            'status' => 1,
            'message' => 'Đã chuyển phòng trọ vào thùng rác',
        ], 200);
    }

    public function trash(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = PhongTro::onlyTrashed()
            ->with(['nhaTro' => fn ($q) => $q->withTrashed(), 'tinDang']);

        if ($user && $user->vai_tro !== 'ADMIN') {
            $query->whereHas('nhaTro', fn ($q) => $q->withTrashed()->where('chu_tro_id', $user->id));
        }

        return response()->json([
            'status' => 1,
            'data' => $query->get(),
        ], 200);
    }

    public function restore(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::onlyTrashed()->find($id);

        if (! $phongTro) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy phòng trọ trong thùng rác',
            ], 404);
        }

        $nhaTro = NhaTro::withTrashed()->find($phongTro->nha_tro_id);
        if (! $nhaTro || ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id)) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền khôi phục phòng trọ này',
            ], 403);
        }

        if ($nhaTro->trashed()) {
            return response()->json([
                'status' => 0,
                'message' => 'Nhà trọ chứa phòng này đang nằm trong thùng rác. Vui lòng khôi phục nhà trọ trước.',
            ], 400);
        }

        $phongTro->restore();

        return response()->json([
            'status' => 1,
            'message' => 'Khôi phục phòng trọ thành công',
        ], 200);
    }

    public function forceDelete(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::onlyTrashed()->find($id);

        if (! $phongTro) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy phòng trọ trong thùng rác',
            ], 404);
        }

        $nhaTro = NhaTro::withTrashed()->find($phongTro->nha_tro_id);
        if (! $nhaTro || ($user->vai_tro !== 'ADMIN' && $nhaTro->chu_tro_id !== $user->id)) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xóa phòng trọ này',
            ], 403);
        }

        if ($phongTro->tin_dang_id !== null && $phongTro->tinDang()->exists()) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể xóa vĩnh viễn phòng trọ này vì đang gắn với tin đăng. Vui lòng hủy tin đăng trước.',
            ], 400);
        }

        if ($phongTro->nguoiOPhongs()->where('trang_thai', 'DANG_O')->exists()) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể xóa vĩnh viễn phòng trọ này vì đang có khách hàng ở trong phòng.',
            ], 400);
        }

        if ($phongTro->nguoiOPhongs()->exists()) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể xóa vĩnh viễn phòng trọ này vì đã có dữ liệu lịch sử khách hàng ở phòng.',
            ], 400);
        }

        if ($phongTro->lichHens()->exists()) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể xóa vĩnh viễn phòng trọ này vì đã có khách hàng đặt lịch hẹn xem phòng.',
            ], 400);
        }

        $phongTro->forceDelete();

        return response()->json([
            'status' => 1,
            'message' => 'Đã xóa vĩnh viễn phòng trọ',
        ], 200);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $phongTro = PhongTro::with('nhaTro')->find($id);

        if (! $phongTro) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy phòng trọ',
            ], 404);
        }

        if ($user->vai_tro !== 'ADMIN' && $phongTro->nhaTro->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xem thông tin phòng trọ này',
            ], 403);
        }

        return response()->json([
            'status' => 1,
            'data' => $phongTro,
        ], 200);
    }
}
