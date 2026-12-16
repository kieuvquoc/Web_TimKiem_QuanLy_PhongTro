<?php

namespace App\Http\Controllers;

use App\Http\Requests\LichHenXemPhongCreateRequest;
use App\Http\Requests\LichHenXemPhongUpdateStatusRequest;
use App\Mail\LichHenMail;
use App\Mail\PhanHoiDatLichHenMail;
use App\Models\LichHenXemPhong;
use App\Models\NguoiOPhong;
use App\Models\PhongTro;
use App\Models\ThongBao;
use App\Models\TinDang;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class LichHenXemPhongController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        $query = LichHenXemPhong::with([
            'khachHang',
            'chuTro',
            'tinDang.phongTros',
            'phongTro',
            'baoCaoViPham',
        ]);

        if ($user->vai_tro === 'ADMIN') {
            // Admin sees all
        } elseif ($user->vai_tro === 'CHU_TRO') {
            $query->where('chu_tro_id', $user->id);
        } else {
            $query->where('khach_hang_id', $user->id);
        }

        $data = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function kiemTraPhongDangO(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->vai_tro !== 'KHACH_HANG') {
            return response()->json([
                'status' => 1,
                'has_active_stay' => false,
                'active_stays' => [],
            ], 200);
        }

        $activeStays = NguoiOPhong::forCustomer($user)
            ->whereIn('trang_thai', ['DANG_O', 'BAO_TRA_PHONG'])
            ->with(['phongTro.nhaTro'])
            ->orderBy('id', 'desc')
            ->get()
            ->map(function (NguoiOPhong $record) {
                $phong = $record->phongTro;
                $nhaTro = $phong?->nhaTro;

                return [
                    'id' => $record->id,
                    'phong_tro_id' => $record->phong_tro_id,
                    'ten_phong' => $phong?->ten_phong ?? ('Phòng #'.$record->phong_tro_id),
                    'ten_nha_tro' => $nhaTro?->ten_nha_tro ?? '',
                    'trang_thai' => $record->trang_thai,
                    'ngay_roi' => $record->ngay_roi?->format('Y-m-d'),
                ];
            });

        return response()->json([
            'status' => 1,
            'has_active_stay' => $activeStays->isNotEmpty(),
            'active_stays' => $activeStays,
        ], 200);
    }

    public function create(LichHenXemPhongCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->vai_tro !== 'KHACH_HANG') {
            return response()->json([
                'status' => 0,
                'message' => 'Chỉ khách thuê mới có quyền đặt lịch xem phòng',
            ], 403);
        }

        // Chặn spam/trùng lặp khi khách đã có lịch hẹn CHO_XAC_NHAN hoặc DA_CHAP_NHAN
        return DB::transaction(function () use ($request, $user): JsonResponse {
            $activeCustomer = User::query()->lockForUpdate()->find($user->id);
            if (! $activeCustomer || $activeCustomer->trang_thai !== 'HOAT_DONG') {
                return response()->json([
                    'status' => 0,
                    'code' => 'ACCOUNT_LOCKED',
                    'message' => 'Tài khoản đã bị khóa.',
                    'ly_do_khoa' => $activeCustomer?->ly_do_khoa,
                ], 403);
            }

            $listingSnapshot = TinDang::find($request->tin_dang_id);
            if (! $listingSnapshot) {
                return response()->json(['status' => 0, 'message' => 'Không tìm thấy tin đăng.'], 404);
            }

            $landlord = User::query()->lockForUpdate()->find($listingSnapshot->chu_tro_id);
            $tinDang = TinDang::query()->lockForUpdate()->find($request->tin_dang_id);

            if (! $landlord || ! in_array($landlord->trang_thai, ['HOAT_DONG', 'CHO_XAC_THUC'], true)
                || ! $tinDang || $tinDang->trang_thai !== 'HIEN_THI'
                || $tinDang->bi_khoa_do_chu_tro) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Tin đăng không còn nhận lịch hẹn hoặc chủ trọ đang tạm ngưng hoạt động.',
                ], 409);
            }

            $linkedRooms = PhongTro::query()
                ->where('tin_dang_id', $tinDang->id)
                ->lockForUpdate()
                ->limit(2)
                ->get(['id']);

            if (! $request->filled('phong_tro_id') && $linkedRooms->count() > 1) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Tin đăng liên kết nhiều phòng; vui lòng chọn chính xác phòng cần xem.',
                ], 409);
            }

            $hasLinkedRooms = $linkedRooms->isNotEmpty();
            $availableRoomQuery = PhongTro::query()
                ->where('tin_dang_id', $tinDang->id)
                ->where('trang_thai', 'CON_TRONG');

            if ($request->filled('phong_tro_id')) {
                $availableRoomQuery->whereKey($request->phong_tro_id);
            } elseif ($hasLinkedRooms) {
                $availableRoomQuery->whereKey($linkedRooms->first()->id);
            }

            $room = $availableRoomQuery->lockForUpdate()->first();

            if (($request->filled('phong_tro_id') || $hasLinkedRooms) && ! $room) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Phòng không thuộc tin đăng này hoặc hiện không còn trống.',
                ], 409);
            }

            $existingAppointmentQuery = LichHenXemPhong::where('khach_hang_id', $user->id)
                ->whereIn('trang_thai', ['CHO_XAC_NHAN', 'DA_CHAP_NHAN'])
                ->where('tin_dang_id', $request->tin_dang_id);

            if ($request->filled('phong_tro_id')) {
                $existingAppointmentQuery->where('phong_tro_id', $request->phong_tro_id);
            }

            if ($existingAppointmentQuery->exists()) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Bạn đã có lịch hẹn đang chờ xác nhận hoặc đã xác nhận cho phòng/tin đăng này rồi.',
                ], 400);
            }

            // Nếu khách chọn "Chuyển đi", cập nhật bản ghi NguoiOPhong hiện tại sang BAO_TRA_PHONG
            // và gửi thông báo riêng tư cho chủ trọ hiện tại (không tiết lộ chủ trọ/phòng mới).
            if ($request->hanh_dong_thue === 'CHUYEN_DI' && $request->filled('ngay_du_kien_tra_phong')) {
                $ngayDuKien = Carbon::parse($request->ngay_du_kien_tra_phong);
                $stayQuery = NguoiOPhong::forCustomer($user)
                    ->whereIn('trang_thai', ['DANG_O', 'BAO_TRA_PHONG'])
                    ->with(['phongTro.nhaTro']);

                if ($request->filled('nguoi_o_phong_id')) {
                    $stayQuery->where('id', $request->nguoi_o_phong_id);
                }

                $activeStays = $stayQuery->get();
                foreach ($activeStays as $stay) {
                    $stay->update([
                        'trang_thai' => 'BAO_TRA_PHONG',
                        'ngay_roi' => $ngayDuKien->toDateString(),
                    ]);

                    $chuTroCuId = $stay->phongTro?->nhaTro?->chu_tro_id;
                    $tenPhongCu = $stay->phongTro?->ten_phong ?? ('Phòng #'.$stay->phong_tro_id);
                    if ($chuTroCuId) {
                        ThongBao::create([
                            'user_id' => $chuTroCuId,
                            'tieu_de' => 'Thông báo dự kiến trả phòng',
                            'noi_dung' => sprintf(
                                'Khách %s đã gửi thông báo dự kiến trả phòng %s vào ngày %s.',
                                $user->ho_ten ?: $stay->ho_ten,
                                $tenPhongCu,
                                $ngayDuKien->format('d/m/Y')
                            ),
                            'loai_thong_bao' => 'BAO_TRA_PHONG',
                            'da_doc' => false,
                        ]);
                    }
                }
            }

            $data = LichHenXemPhong::create([
                'khach_hang_id' => $user->id,
                'chu_tro_id' => $tinDang->chu_tro_id,
                'tin_dang_id' => $request->tin_dang_id,
                'phong_tro_id' => $room?->id,
                'thoi_gian_hen' => $request->thoi_gian_hen,
                'loi_nhan' => $request->loi_nhan,
                'trang_thai' => 'CHO_XAC_NHAN',
            ]);

            // Load relations and send email notification to the landlord
            $data->load(['khachHang', 'chuTro', 'tinDang', 'phongTro']);
            $landlordEmail = $data->chuTro ? $data->chuTro->email : null;
            if ($landlordEmail) {
                try {
                    Mail::to($landlordEmail)->send(new LichHenMail($data));
                } catch (\Exception $e) {
                    Log::error('Lỗi gửi mail đặt lịch hẹn: '.$e->getMessage());
                }
            }

            return response()->json([
                'status' => 1,
                'data' => $data,
                'message' => 'Đặt lịch hẹn thành công, vui lòng chờ chủ trọ xác nhận',
            ], 200);
        });
    }

    public function updateStatus(LichHenXemPhongUpdateStatusRequest $request): JsonResponse
    {
        $user = $request->user();
        $lichHen = LichHenXemPhong::find($request->id);

        if (! $lichHen) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy lịch hẹn',
            ], 404);
        }

        if ($user->vai_tro === 'CHU_TRO' && $lichHen->chu_tro_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền xử lý lịch hẹn này',
            ], 403);
        }

        if ($user->vai_tro === 'KHACH_HANG' && $lichHen->khach_hang_id !== $user->id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không có quyền hủy lịch hẹn này',
            ], 403);
        }

        if ($user->vai_tro === 'KHACH_HANG' && $request->trang_thai !== 'DA_HUY') {
            return response()->json([
                'status' => 0,
                'message' => 'Khách hàng chỉ có quyền chuyển trạng thái sang DA_HUY',
            ], 403);
        }

        $finalStatuses = ['TU_CHOI', 'DA_HUY', 'DA_HOAN_THANH', 'KHONG_DEN'];
        if (in_array($lichHen->trang_thai, $finalStatuses, true)) {
            return response()->json([
                'status' => 0,
                'message' => 'Lịch hẹn này đã kết thúc, không thể thay đổi trạng thái',
            ], 400);
        }

        if ($user->vai_tro === 'CHU_TRO') {
            if ($lichHen->trang_thai === 'CHO_XAC_NHAN' && ! in_array($request->trang_thai, ['DA_CHAP_NHAN', 'TU_CHOI'], true)) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Lịch hẹn đang chờ xác nhận chỉ có thể duyệt hoặc từ chối',
                ], 400);
            }

            if ($lichHen->trang_thai === 'DA_CHAP_NHAN') {
                if (! in_array($request->trang_thai, ['DA_HOAN_THANH', 'KHONG_DEN'], true)) {
                    return response()->json([
                        'status' => 0,
                        'message' => 'Lịch hẹn đã duyệt chỉ có thể chuyển sang đã đến xem hoặc khách không đến',
                    ], 400);
                }

                if ($lichHen->thoi_gian_hen && now()->lt($lichHen->thoi_gian_hen)) {
                    return response()->json([
                        'status' => 0,
                        'message' => 'Chưa tới thời gian hẹn, không thể xác nhận kết quả xem phòng trước giờ hẹn',
                    ], 400);
                }
            }
        }

        if ($user->vai_tro === 'KHACH_HANG') {
            if ($lichHen->trang_thai === 'DA_CHAP_NHAN' && $lichHen->thoi_gian_hen && now()->gte($lichHen->thoi_gian_hen)) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Đã tới hoặc qua thời gian hẹn, bạn không thể tự hủy lịch hẹn này',
                ], 400);
            }
        }

        $lichHen->trang_thai = $request->trang_thai;
        if ($request->trang_thai === 'TU_CHOI') {
            $lichHen->ly_do_tu_choi = $request->ly_do_tu_choi;
        } else {
            $lichHen->ly_do_tu_choi = null;
        }
        $lichHen->save();

        // Send email to customer notifying them of the result
        $lichHen->load(['khachHang', 'tinDang']);
        if ($lichHen->khachHang && $lichHen->khachHang->email) {
            try {
                Mail::to($lichHen->khachHang->email)->send(new PhanHoiDatLichHenMail($lichHen));
            } catch (\Exception $e) {
                Log::error('Lỗi gửi mail phản hồi lịch hẹn: '.$e->getMessage());
            }
        }

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật trạng thái lịch hẹn thành công',
            'data' => $lichHen,
        ], 200);
    }
}
