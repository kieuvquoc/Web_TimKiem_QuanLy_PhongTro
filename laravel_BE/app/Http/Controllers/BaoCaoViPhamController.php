<?php

namespace App\Http\Controllers;

use App\Http\Requests\BaoCaoViPhamCreateRequest;
use App\Http\Requests\BaoCaoViPhamUpdateStatusRequest;
use App\Models\BaoCaoViPham;
use App\Models\LichHenXemPhong;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BaoCaoViPhamController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->vai_tro !== 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $data = BaoCaoViPham::with(['nguoiBaoCao', 'tinDang.chuTro', 'nguoiXuLy', 'lichHen'])
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function baoCaoCuaToi(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        $data = BaoCaoViPham::with(['tinDang', 'lichHen'])
            ->where('nguoi_bao_cao_id', $user->id)
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function create(BaoCaoViPhamCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        if ($user->vai_tro !== 'KHACH_HANG') {
            return response()->json([
                'status' => 0,
                'message' => 'Chỉ khách hàng mới có quyền gửi báo cáo vi phạm từ lịch hẹn xem phòng',
            ], 403);
        }

        $lichHen = LichHenXemPhong::find($request->lich_hen_id);
        if (! $lichHen || (int) $lichHen->khach_hang_id !== (int) $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Bạn không có quyền báo cáo cho lịch hẹn này',
            ], 403);
        }

        if ((int) $lichHen->tin_dang_id !== (int) $request->tin_dang_id) {
            return response()->json([
                'status' => 0,
                'message' => 'Thông tin tin đăng không khớp với lịch hẹn đã chọn',
            ], 400);
        }

        $isCompleted = $lichHen->trang_thai === 'DA_HOAN_THANH';
        $isOverdue24h = $lichHen->trang_thai === 'DA_CHAP_NHAN'
            && $lichHen->thoi_gian_hen
            && now()->greaterThanOrEqualTo($lichHen->thoi_gian_hen->copy()->addHours(24));

        if (! $isCompleted && ! $isOverdue24h) {
            return response()->json([
                'status' => 0,
                'message' => 'Chỉ có thể báo cáo tin đăng sau khi đã đến xem phòng thành công (hoặc sau 24 giờ kể từ giờ hẹn nếu chủ trọ không phản hồi)',
            ], 403);
        }

        $alreadyReported = BaoCaoViPham::where('lich_hen_id', $lichHen->id)->exists();
        if ($alreadyReported) {
            return response()->json([
                'status' => 0,
                'message' => 'Bạn đã gửi báo cáo vi phạm cho lịch hẹn này rồi',
            ], 409);
        }

        $data = BaoCaoViPham::create([
            'nguoi_bao_cao_id' => $user->id,
            'tin_dang_id' => $lichHen->tin_dang_id,
            'lich_hen_id' => $lichHen->id,
            'ly_do' => $request->ly_do,
            'mo_ta' => $request->mo_ta,
            'trang_thai' => 'CHO_XU_LY',
        ]);

        $data->load(['tinDang', 'lichHen']);

        return response()->json([
            'status' => 1,
            'data' => $data,
            'message' => 'Báo cáo vi phạm đã được gửi lên hệ thống',
        ], 200);
    }

    public function updateStatus(BaoCaoViPhamUpdateStatusRequest $request): JsonResponse
    {
        $admin = $request->user();
        if (! $admin || $admin->vai_tro !== 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền thực hiện chức năng này',
            ], 403);
        }

        $report = BaoCaoViPham::with('tinDang')->find($request->id);
        $report->update([
            'trang_thai' => $request->trang_thai,
            'ghi_chu_admin' => $request->ghi_chu_admin,
            'xu_ly_boi' => $admin->id,
            'xu_ly_luc' => now(),
        ]);

        if ($request->trang_thai === 'DA_XU_LY' && $request->boolean('an_tin_dang') && $report->tinDang) {
            $report->tinDang->update([
                'trang_thai' => 'AN_HIEN_THI',
            ]);
        }

        $report->load(['nguoiBaoCao', 'tinDang.chuTro', 'nguoiXuLy', 'lichHen']);

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật trạng thái báo cáo vi phạm thành công',
            'data' => $report,
        ], 200);
    }
}
