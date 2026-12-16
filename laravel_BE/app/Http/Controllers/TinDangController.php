<?php

namespace App\Http\Controllers;

use App\Http\Requests\TinDangChangeStatusRequest;
use App\Http\Requests\TinDangCreateRequest;
use App\Http\Requests\TinDangUpdateRequest;
use App\Mail\DuyetTinMail;
use App\Models\NguoiOPhong;
use App\Models\PhongTro;
use App\Models\TinDang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class TinDangController
{
    public function index(Request $request): JsonResponse
    {
        $query = TinDang::where('trang_thai', 'HIEN_THI')
            ->where('bi_khoa_do_chu_tro', false)
            ->whereHas('chuTro', function ($owner) {
                $owner->whereIn('trang_thai', ['HOAT_DONG', 'CHO_XAC_THUC']);
            })
            ->where(function ($q) {
                $q->whereDoesntHave('phongTros')
                    ->orWhereHas('phongTros', function ($p) {
                        $p->where('trang_thai', 'CON_TRONG');
                    });
            })
            ->with([
                'tinhThanh',
                'quanHuyen',
                'phuongXa',
                'hinhAnhs',
                'tienIchs',
                'phongTros' => fn ($rooms) => $rooms->where('trang_thai', 'CON_TRONG'),
            ]);

        if ($request->filled('q')) {
            $search = '%'.$request->q.'%';
            $query->where(function ($q) use ($search) {
                $q->where('tieu_de', 'like', $search)
                    ->orWhere('dia_chi_chi_tiet', 'like', $search)
                    ->orWhere('mo_ta', 'like', $search);
            });
        }

        if ($request->filled('tinh_thanh_id')) {
            $query->where('tinh_thanh_id', $request->tinh_thanh_id);
        }

        if ($request->filled('quan_huyen_id')) {
            $query->where('quan_huyen_id', $request->quan_huyen_id);
        }

        if ($request->filled('phuong_xa_id')) {
            $query->where('phuong_xa_id', $request->phuong_xa_id);
        }

        if ($request->filled('gia_thue_min')) {
            $query->where('gia_thue_min', '>=', $request->gia_thue_min);
        }

        if ($request->filled('gia_thue_max')) {
            $query->where('gia_thue_min', '<=', $request->gia_thue_max);
        }

        if ($request->filled('dien_tich_min')) {
            $query->where('dien_tich_min', '>=', $request->dien_tich_min);
        }

        if ($request->filled('loai_phong')) {
            $query->where('loai_phong', $request->loai_phong);
        }

        if ($request->filled('tinh_trang_noi_that')) {
            $query->where('tinh_trang_noi_that', $request->tinh_trang_noi_that);
        }

        if ($request->filled('diem_danh_gia')) {
            $query->where('diem_danh_gia', '>=', $request->diem_danh_gia);
        }

        $data = $query->paginate($request->input('limit', 10));

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function tinDangCuaToi(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        $data = TinDang::where('chu_tro_id', $user->id)
            ->with(['tinhThanh', 'quanHuyen', 'phuongXa', 'hinhAnhs', 'tienIchs'])
            ->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function tinDangChoDuyet(Request $request): JsonResponse
    {
        $admin = $request->user();
        if (! $admin || $admin->vai_tro !== 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $data = TinDang::where('trang_thai', 'CHO_XU_LY')
            ->with(['tinhThanh', 'quanHuyen', 'phuongXa', 'hinhAnhs', 'tienIchs', 'chuTro'])
            ->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function create(TinDangCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->vai_tro !== 'CHU_TRO') {
            return response()->json([
                'status' => 0,
                'message' => 'Chỉ chủ trọ mới có quyền thực hiện chức năng này',
            ], 403);
        }

        $phong = PhongTro::with('nhaTro')->find($request->phong_tro_id);
        if (! $phong || ! $phong->nhaTro || (int) $phong->nhaTro->chu_tro_id !== (int) $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Bạn chỉ có thể đăng tin cho phòng thuộc nhà trọ của mình.',
            ], 403);
        }

        if ($phong->tin_dang_id && TinDang::where('id', $phong->tin_dang_id)->exists()) {
            return response()->json([
                'status' => 0,
                'message' => 'Phòng trọ này đã được đăng tin trước đó rồi, không thể đăng thêm tin mới.',
            ], 422);
        }

        $currentTenantsCount = NguoiOPhong::where('phong_tro_id', $phong->id)
            ->whereIn('trang_thai', ['DANG_O', 'BAO_TRA_PHONG'])
            ->count();
        if ($currentTenantsCount >= $phong->suc_chua_toi_da) {
            return response()->json([
                'status' => 0,
                'message' => 'Phòng trọ đã đạt số lượng người ở tối đa, không thể đăng tin. Vui lòng tăng sức chứa phòng nếu muốn đăng tin.',
            ], 422);
        }

        $tinDang = TinDang::create([
            'chu_tro_id' => $user->id,
            'tieu_de' => $request->tieu_de,
            'mo_ta' => $request->mo_ta,
            'dia_chi_chi_tiet' => $request->dia_chi_chi_tiet,
            'phuong_xa_id' => $request->phuong_xa_id,
            'quan_huyen_id' => $request->quan_huyen_id,
            'tinh_thanh_id' => $request->tinh_thanh_id,
            'gia_thue_min' => $request->gia_thue_min,
            'dien_tich_min' => $request->dien_tich_min,
            'loai_phong' => $request->loai_phong,
            'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
            'anh_dai_dien' => $request->anh_dai_dien,
            'vi_do' => $request->vi_do,
            'kinh_do' => $request->kinh_do,
            'ten_lien_he' => $user->ho_ten,
            'so_dien_thoai_lien_he' => $user->so_dien_thoai,
            'trang_thai' => 'CHO_XU_LY',
        ]);

        if ($request->has('tien_ich_ids')) {
            $tinDang->tienIchs()->sync($request->tien_ich_ids);
        }

        // Link phong_tro to this newly created tin_dang and sync room data
        $roomData = [
            'tin_dang_id' => $tinDang->id,
            'gia_thue' => $request->gia_thue_min,
            'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
        ];
        if ($request->filled('dien_tich_min')) {
            $roomData['dien_tich'] = $request->dien_tich_min;
        }
        if ($request->has('tien_ich_ids')) {
            $roomData['tien_ich_ids'] = array_map('intval', $request->tien_ich_ids ?? []);
        }
        if ($request->filled('anh_dai_dien')) {
            $roomData['anh_dai_dien'] = $request->anh_dai_dien;
        }
        $phong->update($roomData);

        return response()->json([
            'status' => 1,
            'data' => $tinDang,
            'message' => 'Đăng tin thành công, vui lòng chờ kiểm duyệt',
        ], 200);
    }

    public function update(TinDangUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $tinDang = TinDang::find($request->id);

        if ($user->vai_tro !== 'ADMIN' && $tinDang->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền chỉnh sửa bài đăng này',
            ], 403);
        }

        $tinDang->update([
            'tieu_de' => $request->tieu_de,
            'mo_ta' => $request->mo_ta,
            'dia_chi_chi_tiet' => $request->dia_chi_chi_tiet,
            'phuong_xa_id' => $request->phuong_xa_id,
            'quan_huyen_id' => $request->quan_huyen_id,
            'tinh_thanh_id' => $request->tinh_thanh_id,
            'gia_thue_min' => $request->gia_thue_min,
            'dien_tich_min' => $request->dien_tich_min,
            'loai_phong' => $request->loai_phong,
            'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
            'anh_dai_dien' => $request->anh_dai_dien,
            'vi_do' => $request->vi_do,
            'kinh_do' => $request->kinh_do,
            'ten_lien_he' => $user->ho_ten,
            'so_dien_thoai_lien_he' => $user->so_dien_thoai,
            'trang_thai' => 'CHO_XU_LY', // Cập nhật lại thì duyệt lại
        ]);

        if ($request->has('tien_ich_ids')) {
            $tinDang->tienIchs()->sync($request->tien_ich_ids);
        }

        // Đồng bộ lại thông tin phòng trọ liên kết (nếu có)
        $linkedRooms = PhongTro::where('tin_dang_id', $tinDang->id)->get();
        foreach ($linkedRooms as $room) {
            $roomData = [
                'gia_thue' => $request->gia_thue_min,
                'tinh_trang_noi_that' => $request->tinh_trang_noi_that,
            ];
            if ($request->filled('dien_tich_min')) {
                $roomData['dien_tich'] = $request->dien_tich_min;
            }
            if ($request->has('tien_ich_ids')) {
                $roomData['tien_ich_ids'] = array_map('intval', $request->tien_ich_ids ?? []);
            }
            $room->update($roomData);
        }

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật bài đăng thành công',
            'data' => $tinDang,
        ], 200);
    }

    public function changeStatus(TinDangChangeStatusRequest $request): JsonResponse
    {
        $admin = $request->user();
        if (! $admin || $admin->vai_tro !== 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $tinDang = TinDang::find($request->id);

        if (! $tinDang) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy tin đăng.',
            ], 404);
        }

        if ($request->trang_thai === 'HIEN_THI'
            && ! in_array($tinDang->chuTro?->trang_thai, ['HOAT_DONG', 'CHO_XAC_THUC'], true)) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể hiển thị tin đăng khi tài khoản chủ trọ chưa hoạt động.',
            ], 422);
        }

        $tinDang->trang_thai = $request->trang_thai;
        $tinDang->duyet_boi = $admin->id;
        $tinDang->duyet_luc = now();

        if ($request->trang_thai === 'TU_CHOI') {
            $tinDang->ly_do_tu_choi = $request->ly_do_tu_choi;
        } else {
            $tinDang->ly_do_tu_choi = null;
        }

        $tinDang->save();

        // Send email to landlord notifying of the decision
        $tinDang->load('chuTro');
        if ($tinDang->chuTro && $tinDang->chuTro->email) {
            try {
                Mail::to($tinDang->chuTro->email)->send(new DuyetTinMail($tinDang));
            } catch (\Exception $e) {
                Log::error('Lỗi gửi mail duyệt tin: '.$e->getMessage());
            }
        }

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật trạng thái duyệt tin thành công',
            'data' => $tinDang,
        ], 200);
    }

    public function show(string $id): JsonResponse
    {
        $tinDang = TinDang::with([
            'tinhThanh',
            'quanHuyen',
            'phuongXa',
            'hinhAnhs',
            'tienIchs',
            'phongTros' => fn ($rooms) => $rooms->where('trang_thai', 'CON_TRONG'),
            'chuTro',
        ])
            ->where('trang_thai', 'HIEN_THI')
            ->where('bi_khoa_do_chu_tro', false)
            ->whereHas('chuTro', function ($owner) {
                $owner->whereIn('trang_thai', ['HOAT_DONG', 'CHO_XAC_THUC']);
            })
            ->where(function ($query) {
                $query->whereDoesntHave('phongTros')
                    ->orWhereHas('phongTros', function ($room) {
                        $room->where('trang_thai', 'CON_TRONG');
                    });
            })
            ->find($id);

        if (! $tinDang) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy tin đăng',
            ], 404);
        }

        return response()->json([
            'status' => 1,
            'data' => $tinDang,
        ], 200);
    }

    public function delete(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $tinDang = TinDang::find($id);

        if (! $tinDang) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy tin đăng',
            ], 404);
        }

        if ($user->vai_tro !== 'ADMIN' && $tinDang->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xóa bài đăng này',
            ], 403);
        }

        $tinDang->delete();

        return response()->json([
            'status' => 1,
            'message' => 'Xóa tin đăng thành công',
        ], 200);
    }
}
