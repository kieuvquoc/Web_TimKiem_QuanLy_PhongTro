import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./QuanLyTaiKhoanNguoiDung.css";

const API_BASE = "http://127.0.0.1:8000/api";
const ROLE_LABELS = {
  KHACH_HANG: "Khách hàng",
  CHU_TRO: "Chủ trọ",
  ADMIN: "Admin",
};
const STATUS_LABELS = {
  HOAT_DONG: "Hoạt động",
  BI_KHOA: "Bị khóa",
  CHO_XAC_THUC: "Chờ xác thực",
};

export default function QuanLyTaiKhoanNguoiDung() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user") || "null");

  const loadUsers = useCallback(async () => {
    if (!token) {
      setError("Vui lòng đăng nhập bằng tài khoản quản trị.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`${API_BASE}/admin/user`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data?.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Không thể tải danh sách tài khoản.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const stats = useMemo(() => ({
    total: users.length,
    active: users.filter((user) => user.trang_thai === "HOAT_DONG").length,
    locked: users.filter((user) => user.trang_thai === "BI_KHOA").length,
    landlords: users.filter((user) => user.vai_tro === "CHU_TRO").length,
  }), [users]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("vi");
    return users.filter((user) => {
      const matchesRole = roleFilter === "ALL" || user.vai_tro === roleFilter;
      const matchesStatus = statusFilter === "ALL" || user.trang_thai === statusFilter;
      const searchableText = [user.id, user.ho_ten, user.email, user.so_dien_thoai]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi");
      return matchesRole && matchesStatus && searchableText.includes(normalizedSearch);
    });
  }, [users, search, roleFilter, statusFilter]);

  const changeStatus = async (user) => {
    const locking = user.trang_thai !== "BI_KHOA";
    let reason = null;
    if (locking) {
      let impactResponse;
      try {
        impactResponse = await axios.get(`${API_BASE}/admin/user/${user.id}/lock-impact`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (requestError) {
        window.alert(requestError.response?.data?.message || "Không thể tải ảnh hưởng của thao tác khóa.");
        return;
      }

      const impact = impactResponse.data?.data || {};
      const impactMessage = user.vai_tro === "CHU_TRO"
        ? `Tin đang hiển thị sẽ chuyển về chờ duyệt: ${impact.tin_dang_se_an || 0}. Lịch hẹn sắp diễn ra đang chờ/đã nhận sẽ bị hủy: ${impact.lich_hen_se_huy || 0}.`
        : "Lịch sử lịch hẹn, người ở, đánh giá và báo cáo sẽ được giữ nguyên.";
      if (!window.confirm(`Khóa tài khoản ${user.ho_ten}?\n\n${impactMessage}`)) return;
    }

    if (locking) {
      reason = window.prompt(`Nhập lý do khóa tài khoản ${user.ho_ten}:`);
      if (reason === null) return;
      reason = reason.trim();
      if (!reason) {
        window.alert("Vui lòng nhập lý do khóa tài khoản.");
        return;
      }
    }

    setUpdatingId(user.id);
    try {
      await axios.post(
        `${API_BASE}/admin/user/${user.id}/change-status`,
        { trang_thai: locking ? "BI_KHOA" : "HOAT_DONG", ly_do_khoa: reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await loadUsers();
    } catch (requestError) {
      window.alert(requestError.response?.data?.message || "Không thể cập nhật trạng thái tài khoản.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="qltk-page">
      <div className="qltk-header">
        <div>
          <p className="qltk-subtitle">Quản lý hệ thống</p>
          <h2>Quản lý <span>Tài khoản người dùng</span></h2>
        </div>
        <button className="qltk-refresh-btn" onClick={loadUsers} disabled={loading}>
          <i className={`fa-solid fa-rotate-right${loading ? " fa-spin" : ""}`}></i>
          Làm mới
        </button>
      </div>

      <div className="qltk-stat-list">
        <StatCard color="blue" icon="fa-users" label="Tổng tài khoản" value={stats.total} />
        <StatCard color="green" icon="fa-user-check" label="Đang hoạt động" value={stats.active} />
        <StatCard color="red" icon="fa-user-lock" label="Bị khóa" value={stats.locked} />
        <StatCard color="yellow" icon="fa-house-user" label="Chủ trọ" value={stats.landlords} />
      </div>

      <div className="qltk-card">
        <div className="qltk-toolbar">
          <div className="qltk-search">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm họ tên, email, số điện thoại, ID..." />
          </div>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="ALL">Tất cả vai trò</option>
            <option value="KHACH_HANG">Khách hàng</option>
            <option value="CHU_TRO">Chủ trọ</option>
            <option value="ADMIN">Admin</option>
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="HOAT_DONG">Hoạt động</option>
            <option value="BI_KHOA">Bị khóa</option>
            <option value="CHO_XAC_THUC">Chờ xác thực</option>
          </select>
        </div>

        {error && <div className="alert alert-danger m-3">{error}</div>}
        <div className="table-responsive">
          <table className="qltk-table">
            <thead><tr><th>ID</th><th>Tài khoản</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th>Hành động</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-5">Đang tải danh sách tài khoản...</td></tr>
              ) : filteredUsers.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-5 text-muted">Không tìm thấy tài khoản phù hợp.</td></tr>
              ) : filteredUsers.map((user) => {
                const isLocked = user.trang_thai === "BI_KHOA";
                const isCurrentUser = Number(user.id) === Number(currentUser?.id);
                const roleClass = user.vai_tro === "ADMIN" ? "admin" : user.vai_tro === "CHU_TRO" ? "landlord" : "customer";
                return (
                  <tr key={user.id}>
                    <td><span className="qltk-id">#{user.id}</span></td>
                    <td><div className="qltk-user"><div className="qltk-avatar">{user.ho_ten?.charAt(0) || "?"}</div><div><h6>{user.ho_ten || "Chưa cập nhật"}</h6><p>{user.email ? `@${user.email.split("@")[0]}` : ""}</p></div></div></td>
                    <td><div className="qltk-contact"><p><i className="fa-solid fa-envelope"></i>{user.email || "Chưa cập nhật"}</p><p><i className="fa-solid fa-phone"></i>{user.so_dien_thoai || "Chưa cập nhật"}</p></div></td>
                    <td><span className={`qltk-role ${roleClass}`}>{ROLE_LABELS[user.vai_tro] || user.vai_tro}</span></td>
                    <td><span className={`qltk-status ${isLocked ? "locked" : user.trang_thai === "HOAT_DONG" ? "active" : "pending"}`}><span></span>{STATUS_LABELS[user.trang_thai] || user.trang_thai}</span>{isLocked && user.ly_do_khoa && <small className="d-block text-muted mt-1">{user.ly_do_khoa}</small>}</td>
                    <td><div className="qltk-actions">{isCurrentUser ? <span className="text-muted small">Tài khoản hiện tại</span> : user.vai_tro === "ADMIN" ? <span className="text-muted small">Không quản lý trạng thái Admin</span> : <button disabled={updatingId === user.id} className={isLocked ? "qltk-unlock-btn" : "qltk-lock-btn"} onClick={() => changeStatus(user)}><i className={`fa-solid ${isLocked ? "fa-unlock" : "fa-lock"}`}></i>{updatingId === user.id ? "Đang cập nhật" : isLocked ? "Mở khóa" : "Khóa"}</button>}</div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ color, icon, label, value }) {
  return <div className="qltk-stat-card"><div className={`qltk-stat-icon ${color}`}><i className={`fa-solid ${icon}`}></i></div><div><p>{label}</p><h4>{value}</h4></div></div>;
}
