import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./QuanLyThongTinKhachHang.css";

export default function QuanLyThongTinKhachHang() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [hoTen, setHoTen] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");
  const [email, setEmail] = useState("");
  
  // Alert messages
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdErr, setPwdErr] = useState("");

  const [loading, setLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  // Password fields
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");

  const token = localStorage.getItem("token");
  const [appointments, setAppointments] = useState([]);
  const [reportsCount, setReportsCount] = useState(0);
  const [supportTickets, setSupportTickets] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintTitle, setComplaintTitle] = useState("");
  const [complaintContent, setComplaintContent] = useState("");
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [complaintMsg, setComplaintMsg] = useState("");
  const [complaintErr, setComplaintErr] = useState("");

  const loadAppointments = useCallback(() => {
    if (!token) return;
    axios.get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1) {
        setAppointments(res.data.data);
      }
    })
    .catch(err => console.error("Lỗi lấy danh sách lịch hẹn:", err));
  }, [token]);

  const loadMyReportsCount = useCallback(() => {
    if (!token) return;
    axios.get("http://127.0.0.1:8000/api/bao-cao-vi-pham/my-reports", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1 && Array.isArray(res.data.data)) {
        setReportsCount(res.data.data.length);
      }
    })
    .catch(err => console.error("Lỗi lấy số lượng báo cáo:", err));
  }, [token]);

  const loadSupportTickets = useCallback(() => {
    if (!token) return;
    axios.get("http://127.0.0.1:8000/api/phieu-ho-tro", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1 && Array.isArray(res.data.data)) {
        setSupportTickets(res.data.data);
      }
    })
    .catch(err => console.error("Lỗi lấy danh sách phiếu hỗ trợ:", err));
  }, [token]);

  const handleCancelAppointment = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy lịch hẹn này không?")) return;
    try {
      const res = await axios.post("http://127.0.0.1:8000/api/lich-hen-xem-phong/update-status", {
        id: id,
        trang_thai: "DA_HUY"
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.status === 1) {
        alert("Đã hủy lịch hẹn thành công.");
        loadAppointments();
      } else {
        alert(res.data.message || "Hủy lịch hẹn thất bại.");
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Lỗi khi hủy lịch hẹn.");
    }
  };

  const openComplaintModal = (item) => {
    const timeText = item.thoi_gian_hen
      ? new Date(item.thoi_gian_hen).toLocaleString("vi-VN")
      : "";
    const statusText = item.trang_thai === "KHONG_DEN"
      ? "Chủ trọ đánh dấu không đến sai sự thật"
      : "Chủ trọ không liên lạc được / Bom hẹn";
    setComplaintTarget(item);
    setComplaintTitle(`Khiếu nại lịch hẹn #${item.id}: ${item.tin_dang?.tieu_de || "Phòng trọ"}`);
    setComplaintContent(
      `Mã lịch hẹn: #${item.id}\n` +
      `Tin đăng: [Mã ${item.tin_dang_id}] ${item.tin_dang?.tieu_de || ""}\n` +
      `Thời gian hẹn: ${timeText}\n` +
      `Vấn đề: ${statusText}\n` +
      `Chi tiết: `
    );
    setComplaintErr("");
    setComplaintMsg("");
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!complaintTitle.trim() || !complaintContent.trim()) {
      setComplaintErr("Vui lòng nhập đầy đủ tiêu đề và nội dung khiếu nại.");
      return;
    }

    setComplaintLoading(true);
    setComplaintErr("");
    try {
      const res = await axios.post("http://127.0.0.1:8000/api/phieu-ho-tro", {
        tieu_de: complaintTitle.trim(),
        noi_dung: complaintContent.trim(),
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.status === 1) {
        setComplaintMsg("Đã gửi khiếu nại lên ban quản trị thành công!");
        setComplaintTarget(null);
        loadSupportTickets();
      } else {
        setComplaintErr(res.data.message || "Gửi khiếu nại thất bại.");
      }
    } catch (err) {
      setComplaintErr(err.response?.data?.message || "Đã xảy ra lỗi khi gửi khiếu nại.");
    } finally {
      setComplaintLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
    loadMyReportsCount();
    loadSupportTickets();
  }, [loadAppointments, loadMyReportsCount, loadSupportTickets]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Fetch customer profile on mount
  useEffect(() => {
    if (!token) return;

    axios.post("http://127.0.0.1:8000/api/user/profile", {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1) {
        const u = res.data.data;
        setUser(u);
        setHoTen(u.ho_ten || "");
        setSoDienThoai(u.so_dien_thoai || "");
        setEmail(u.email || "");
        localStorage.setItem("user", JSON.stringify(u));
      }
    })
    .catch(err => {
      console.error("Lỗi lấy thông tin profile khách hàng:", err);
      // Fallback
      const localUserStr = localStorage.getItem("user");
      if (localUserStr) {
        const u = JSON.parse(localUserStr);
        setUser(u);
        setHoTen(u.ho_ten || "");
        setSoDienThoai(u.so_dien_thoai || "");
        setEmail(u.email || "");
      }
    });
  }, [token]);

  // Handle Save Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setLoading(true);

    if (!hoTen.trim()) {
      setProfileErr("Họ và tên không được để trống.");
      setLoading(false);
      return;
    }

    try {
      const res = await axios.post("http://127.0.0.1:8000/api/user/update-profile", {
        ho_ten: hoTen,
        so_dien_thoai: soDienThoai
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.status === 1) {
        setProfileMsg("Cập nhật thông tin thành công!");
        const updated = res.data.data;
        setUser(updated);
        localStorage.setItem("user", JSON.stringify(updated));
        
        // Notify other components (Header)
        window.dispatchEvent(new Event("storage"));
      } else {
        setProfileErr(res.data.message || "Cập nhật thất bại.");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setProfileErr(err.response.data.message);
      } else {
        setProfileErr("Đã xảy ra lỗi khi cập nhật thông tin.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Reset profile changes
  const handleCancelChanges = () => {
    if (user) {
      setHoTen(user.ho_ten || "");
      setSoDienThoai(user.so_dien_thoai || "");
      setProfileMsg("");
      setProfileErr("");
    }
  };

  // Handle Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg("");
    setPwdErr("");

    if (!matKhauCu || !matKhauMoi || !xacNhanMatKhau) {
      setPwdErr("Vui lòng điền đầy đủ các thông tin mật khẩu.");
      return;
    }

    if (matKhauMoi.length < 6) {
      setPwdErr("Mật khẩu mới phải có tối thiểu 6 ký tự.");
      return;
    }

    if (matKhauMoi !== xacNhanMatKhau) {
      setPwdErr("Mật khẩu mới và xác nhận mật khẩu không trùng khớp.");
      return;
    }

    setPwdLoading(true);

    try {
      const res = await axios.post("http://127.0.0.1:8000/api/user/change-password", {
        mat_khau_cu: matKhauCu,
        mat_khau_moi: matKhauMoi
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.status === 1) {
        setPwdMsg("Đổi mật khẩu thành công!");
        setMatKhauCu("");
        setMatKhauMoi("");
        setXacNhanMatKhau("");
        setTimeout(() => setShowPwdForm(false), 2000);
      } else {
        setPwdErr(res.data.message || "Đổi mật khẩu thất bại.");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setPwdErr(err.response.data.message);
      } else {
        setPwdErr("Mật khẩu cũ không chính xác hoặc có lỗi xảy ra.");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="customer-profile-page">
      <div className="customer-profile-container">
        <div className="customer-profile-header">
          <div>
            <div className="customer-breadcrumb">
              <span>Khách hàng</span>
              <i className="fa-solid fa-chevron-right"></i>
              <b>Thông tin cá nhân</b>
            </div>

            <h2>Quản lý thông tin cá nhân</h2>
            <p>
              Cập nhật thông tin tài khoản, thông tin liên hệ và theo dõi hoạt động
              thuê phòng của bạn.
            </p>
          </div>

          <div className="customer-header-icon">
            <i className="fa-solid fa-user"></i>
          </div>
        </div>

        <div className="customer-profile-layout">
          <div className="customer-left-card">
            <div className="customer-cover"></div>

            <div className="customer-avatar-wrap">
              <div className="customer-avatar">
                <i className="fa-solid fa-user"></i>
              </div>

              <button type="button" className="customer-avatar-btn">
                <i className="fa-solid fa-camera"></i>
              </button>
            </div>

            <div className="customer-info-main">
              <h4>{hoTen || "Khách hàng"}</h4>
              <p>Khách hàng</p>

              <span className="customer-status">
                <i className="fa-solid fa-circle"></i>
                {user?.trang_thai === "HOAT_DONG" ? "Đang hoạt động" : "Chờ xác thực"}
              </span>
            </div>

            <div className="customer-info-list">
              <div className="customer-info-item">
                <i className="fa-solid fa-envelope"></i>
                <div>
                  <span>Email</span>
                  <b>{email || "Chưa cập nhật"}</b>
                </div>
              </div>

              <div className="customer-info-item">
                <i className="fa-solid fa-phone"></i>
                <div>
                  <span>Số điện thoại</span>
                  <b>{soDienThoai || "Chưa cập nhật"}</b>
                </div>
              </div>

              <div className="customer-info-item">
                <i className="fa-solid fa-location-dot"></i>
                <div>
                  <span>Địa chỉ</span>
                  <b>Đà Nẵng, Việt Nam</b>
                </div>
              </div>

              <div className="customer-info-item">
                <i className="fa-solid fa-calendar-days"></i>
                <div>
                  <span>Ngày tham gia</span>
                  <b>
                    {user?.tao_luc
                      ? new Date(user.tao_luc).toLocaleDateString("vi-VN")
                      : "12/06/2026"}
                  </b>
                </div>
              </div>
            </div>
          </div>

          <div className="customer-right">
            <div className="customer-stat-grid">
              <div className="customer-stat-card">
                <div className="stat-icon blue">
                  <i className="fa-solid fa-calendar-check"></i>
                </div>
                <div>
                  <h4>{appointments.length}</h4>
                  <p>Lịch hẹn đã đặt</p>
                </div>
              </div>

              <div className="customer-stat-card">
                <div className="stat-icon green">
                  <i className="fa-solid fa-house-circle-check"></i>
                </div>
                <div>
                  <h4>{appointments.filter((a) => a.trang_thai === "DA_HOAN_THANH").length}</h4>
                  <p>Đã đến xem phòng</p>
                </div>
              </div>

              <div className="customer-stat-card">
                <div className="stat-icon yellow">
                  <i className="fa-solid fa-flag"></i>
                </div>
                <div>
                  <h4>{reportsCount}</h4>
                  <p>Báo cáo đã gửi</p>
                </div>
              </div>
            </div>

            <div className="customer-form-card">
              <div className="customer-card-title">
                <div>
                  <h5>Thông tin tài khoản</h5>
                  <p>Cập nhật thông tin cơ bản của bạn</p>
                </div>

                <span className="customer-role-badge">
                  <i className="fa-solid fa-user-check"></i>
                  Khách hàng
                </span>
              </div>

              <form onSubmit={handleSaveProfile}>
                {profileMsg && <div className="alert alert-success">{profileMsg}</div>}
                {profileErr && <div className="alert alert-danger">{profileErr}</div>}

                <div className="row g-3">
                  <div className="col-lg-6">
                    <label className="customer-label">Họ và tên</label>
                    <input
                      type="text"
                      className="form-control customer-input"
                      value={hoTen}
                      onChange={(e) => setHoTen(e.target.value)}
                    />
                  </div>

                  <div className="col-lg-6">
                    <label className="customer-label">Email (Không thể sửa)</label>
                    <input
                      type="email"
                      className="form-control customer-input"
                      value={email}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-lg-6">
                    <label className="customer-label">Số điện thoại</label>
                    <input
                      type="text"
                      className="form-control customer-input"
                      value={soDienThoai}
                      onChange={(e) => setSoDienThoai(e.target.value)}
                    />
                  </div>

                  <div className="col-lg-6">
                    <label className="customer-label">Vai trò</label>
                    <input
                      type="text"
                      className="form-control customer-input"
                      value={user?.vai_tro || "KHACH_HANG"}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-lg-6">
                    <label className="customer-label">Trạng thái tài khoản</label>
                    <input
                      type="text"
                      className="form-control customer-input"
                      value={user?.trang_thai === "HOAT_DONG" ? "Đang hoạt động" : user?.trang_thai || "Đang hoạt động"}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-lg-6">
                    <label className="customer-label">Số dư ví</label>
                    <input
                      type="text"
                      className="form-control customer-input"
                      value={user ? Number(user.so_du).toLocaleString("vi-VN") + " VNĐ" : "0 VNĐ"}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>
                </div>

                <div className="customer-form-actions mt-4">
                  <button
                    type="button"
                    className="customer-cancel-btn"
                    onClick={handleCancelChanges}
                  >
                    <i className="fa-solid fa-rotate-left"></i>
                    Hủy thay đổi
                  </button>

                  <button
                    type="submit"
                    className="customer-save-btn"
                    disabled={loading}
                  >
                    <i className="fa-solid fa-floppy-disk"></i>
                    {loading ? "Đang lưu..." : "Lưu thông tin"}
                  </button>
                </div>
              </form>
            </div>

            {/* Change Password Card for Customer */}
            <div className="customer-form-card mt-3">
              <div className="customer-card-title d-flex justify-content-between align-items-center">
                <div>
                  <h5>Mật khẩu và bảo mật</h5>
                  <p>Thay đổi mật khẩu đăng nhập tài khoản</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPwdForm(!showPwdForm);
                    setPwdMsg("");
                    setPwdErr("");
                  }}
                  className="btn btn-outline-primary btn-sm"
                >
                  {showPwdForm ? "Đóng" : "Thay đổi mật khẩu"}
                </button>
              </div>

              {showPwdForm && (
                <form onSubmit={handleChangePassword} className="p-3 border rounded bg-light mt-3">
                  {pwdMsg && <div className="alert alert-success py-2">{pwdMsg}</div>}
                  {pwdErr && <div className="alert alert-danger py-2">{pwdErr}</div>}

                  <div className="mb-3">
                    <label className="form-label fs-7 fw-bold">Mật khẩu hiện tại</label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      value={matKhauCu}
                      onChange={(e) => setMatKhauCu(e.target.value)}
                      placeholder="Nhập mật khẩu hiện tại"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fs-7 fw-bold">Mật khẩu mới</label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      value={matKhauMoi}
                      onChange={(e) => setMatKhauMoi(e.target.value)}
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fs-7 fw-bold">Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      value={xacNhanMatKhau}
                      onChange={(e) => setXacNhanMatKhau(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                    />
                  </div>

                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={pwdLoading}
                    >
                      {pwdLoading ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}