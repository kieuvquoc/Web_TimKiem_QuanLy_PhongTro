<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE `nguoi_o_phong` MODIFY COLUMN `trang_thai` ENUM('DANG_O', 'BAO_TRA_PHONG', 'DA_ROI') NOT NULL DEFAULT 'DANG_O'");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE `nguoi_o_phong` MODIFY COLUMN `trang_thai` ENUM('DANG_O', 'DA_ROI') NOT NULL DEFAULT 'DANG_O'");
        }
    }
};
