<?php

namespace App\Http\Controllers;

use App\Http\Requests\UserChangePasswordRequest;
use App\Http\Requests\UserUpdateProfileRequest;
use App\Models\LichHenXemPhong;
use App\Models\TinDang;
use App\Models\User;
use App\Services\AdminUserStatusService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController
{
    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        return response()->json([
            'status' => 1,
            'data' => $user,
        ], 200);
    }

    public function updateProfile(UserUpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        $user->update($request->only(['ho_ten', 'so_dien_thoai', 'avatar_url']));

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật thông tin thành công',
            'data' => $user,
        ], 200);
    }

    public function changePassword(UserChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        if (! Hash::check($request->mat_khau_cu, $user->password)) {
            return response()->json([
                'status' => 0,
                'message' => 'Mật khẩu cũ không chính xác',
            ], 400);
        }

        $user->update([
            'password' => Hash::make($request->mat_khau_moi),
        ]);

        return response()->json([
            'status' => 1,
            'message' => 'Đổi mật khẩu thành công',
        ], 200);
    }

    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->has('vai_tro')) {
            $query->where('vai_tro', $request->vai_tro);
        }

        if ($request->has('trang_thai')) {
            $query->where('trang_thai', $request->trang_thai);
        } else {
            $query->where('trang_thai', '!=', 'DA_XOA');
        }

        $data = $query->get();

        return response()->json([
            'status' => 1,
            'data' => $data,
        ], 200);
    }

    public function lockImpact(string $id): JsonResponse
    {
        $user = User::where('trang_thai', '!=', 'DA_XOA')->find($id);

        if (! $user || ! in_array($user->vai_tro, ['CHU_TRO', 'KHACH_HANG'], true)) {
            return response()->json(['status' => 0, 'message' => 'Không tìm thấy tài khoản có thể khóa.'], 404);
        }

        return response()->json([
            'status' => 1,
            'data' => [
                'user_id' => $user->id,
                'ho_ten' => $user->ho_ten,
                'vai_tro' => $user->vai_tro,
                'tin_dang_se_an' => $user->vai_tro === 'CHU_TRO'
                    ? TinDang::where('chu_tro_id', $user->id)->where('trang_thai', 'HIEN_THI')->count()
                    : 0,
                'lich_hen_se_huy' => LichHenXemPhong::where('chu_tro_id', $user->id)
                    ->whereIn('trang_thai', ['CHO_XAC_NHAN', 'DA_CHAP_NHAN'])
                    ->where('thoi_gian_hen', '>=', now())
                    ->count(),
            ],
        ]);
    }

    public function adminChangeStatus(Request $request, string $id, AdminUserStatusService $statusService): JsonResponse
    {
        $validated = $request->validate([
            'trang_thai' => 'required|in:HOAT_DONG,BI_KHOA,CHO_XAC_THUC,DA_XOA',
            'ly_do_khoa' => 'required_if:trang_thai,BI_KHOA,DA_XOA|nullable|string|max:2000',
        ]);

        $user = $statusService->change($request->user(), (int) $id, $validated);

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật trạng thái tài khoản thành công.',
            'data' => $user,
        ]);
    }

    public function changeStatusLegacy(Request $request, AdminUserStatusService $statusService): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|integer|exists:user,id',
            'trang_thai' => 'required|in:HOAT_DONG,BI_KHOA,CHO_XAC_THUC,DA_XOA',
            'ly_do_khoa' => 'required_if:trang_thai,BI_KHOA,DA_XOA|nullable|string|max:2000',
        ]);

        $user = $statusService->change($request->user(), (int) $validated['id'], $validated);

        return response()->json(['status' => 1, 'data' => $user, 'message' => 'Cập nhật trạng thái tài khoản thành công.']);
    }

    public function adminDestroy(Request $request, string $id, AdminUserStatusService $statusService): JsonResponse
    {
        $validated = $request->validate(['ly_do_khoa' => 'required|string|max:2000']);
        $statusService->change($request->user(), (int) $id, [
            'trang_thai' => 'DA_XOA',
            'ly_do_khoa' => $validated['ly_do_khoa'],
        ]);

        return response()->json(['status' => 1, 'message' => 'Tài khoản đã được chuyển sang trạng thái DA_XOA.']);
    }

    public function changeStatus(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'trang_thai' => 'required|in:HOAT_DONG,BI_KHOA,CHO_XAC_THUC',
            'ly_do_khoa' => 'required_if:trang_thai,BI_KHOA|nullable|string|max:1000',
        ]);

        if ((int) $request->user()->id === (int) $id) {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể thay đổi trạng thái tài khoản đang đăng nhập.',
            ], 422);
        }

        $user = User::where('trang_thai', '!=', 'DA_XOA')->find($id);

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy tài khoản người dùng.',
            ], 404);
        }

        if ($user->vai_tro === 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Không thể khóa hoặc thay đổi trạng thái tài khoản Admin.',
            ], 403);
        }

        $user->trang_thai = $validated['trang_thai'];
        $user->ly_do_khoa = $validated['trang_thai'] === 'BI_KHOA'
            ? trim($validated['ly_do_khoa'])
            : null;
        $user->save();

        if ($user->trang_thai === 'BI_KHOA') {
            $user->tokens()->delete();
        }

        return response()->json([
            'status' => 1,
            'message' => 'Cập nhật trạng thái tài khoản thành công.',
            'data' => $user,
        ], 200);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $user = User::find($id);

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Không tìm thấy người dùng',
            ], 404);
        }

        $user->update([
            'trang_thai' => 'DA_XOA',
        ]);

        return response()->json([
            'status' => 1,
            'message' => 'Xóa tài khoản người dùng thành công',
        ], 200);
    }

    public function nangCapLenChuTro(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 0,
                'message' => 'Chưa đăng nhập',
            ], 401);
        }

        if ($user->vai_tro === 'CHU_TRO') {
            return response()->json([
                'status' => 0,
                'message' => 'Tài khoản của bạn đã là chủ trọ',
            ], 400);
        }

        if ($user->vai_tro === 'ADMIN') {
            return response()->json([
                'status' => 0,
                'message' => 'Tài khoản Admin không cần nâng cấp',
            ], 400);
        }

        $user->update([
            'vai_tro' => 'CHU_TRO',
            'trang_thai' => 'HOAT_DONG',
        ]);

        return response()->json([
            'status' => 1,
            'message' => 'Nâng cấp tài khoản thành chủ trọ thành công!',
            'data' => $user,
        ], 200);
    }
}
