<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lich_hen_xem_phong', function (Blueprint $table) {
            $table->enum('trang_thai', [
                'CHO_XAC_NHAN',
                'DA_CHAP_NHAN',
                'TU_CHOI',
                'DA_HUY',
                'DA_HOAN_THANH',
                'KHONG_DEN',
            ])->default('CHO_XAC_NHAN')->change();
        });

        Schema::table('bao_cao_vi_pham', function (Blueprint $table) {
            $table->unsignedBigInteger('lich_hen_id')->nullable()->after('tin_dang_id');
            $table->enum('ly_do', [
                'SAI_THONG_TIN',
                'PHONG_KHONG_TON_TAI',
                'LUA_DAO',
                'SAI_GIA',
                'SAI_HINH_ANH',
                'CHU_TRO_KHONG_PHU_HOP',
                'CHU_TRO_BOM_HEN',
                'KHAC',
            ])->change();

            $table->foreign('lich_hen_id')
                ->references('id')
                ->on('lich_hen_xem_phong')
                ->onDelete('set null');
            $table->unique('lich_hen_id', 'uq_bao_cao_lich_hen');
        });
    }

    public function down(): void
    {
        Schema::table('bao_cao_vi_pham', function (Blueprint $table) {
            $table->dropForeign(['lich_hen_id']);
            $table->dropUnique('uq_bao_cao_lich_hen');
            $table->dropColumn('lich_hen_id');
            $table->enum('ly_do', [
                'SAI_THONG_TIN',
                'PHONG_KHONG_TON_TAI',
                'LUA_DAO',
                'SAI_GIA',
                'SAI_HINH_ANH',
                'CHU_TRO_KHONG_PHU_HOP',
                'KHAC',
            ])->change();
        });

        Schema::table('lich_hen_xem_phong', function (Blueprint $table) {
            $table->enum('trang_thai', [
                'CHO_XAC_NHAN',
                'DA_CHAP_NHAN',
                'TU_CHOI',
                'DA_HUY',
                'DA_HOAN_THANH',
            ])->default('CHO_XAC_NHAN')->change();
        });
    }
};
