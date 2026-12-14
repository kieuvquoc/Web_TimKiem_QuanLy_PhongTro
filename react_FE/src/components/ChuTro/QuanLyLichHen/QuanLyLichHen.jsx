import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import "./QuanLyLichHen.css";

export default function QuanLyLichHen() {
  const [appointments, setAppointments] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchText, setSearchText] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const token = localStorage.getItem("token");
  const [loading, setLoading] = useState(() => Boolean(token));

  // Load appointments
  const loadAppointments = () => {
    if (!token) return;
    setLoading(true);
    axios.get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1) {
        setAppointments(res.data.data);
      }
    })
    .catch(err => console.error("Lỗi lấy danh sách lịch hẹn của chủ trọ:", err))
    .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!token) return;
    let mounted = true;
    axios.get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (mounted && res.data.status === 1) {
        setAppointments(res.data.data);
      }
    })
    .catch(err => console.error("Lỗi lấy danh sách lịch hẹn của chủ trọ:", err))
    .finally(() => {
      if (mounted) setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Filter and search logic
  const filteredAppointments = useMemo(() => {
    let result = [...appointments];

    if (selectedStatus !== "ALL") {
      result = result.filter(item => item.trang_thai === selectedStatus);
    }

    if (searchText.trim() !== "") {
      const search = searchText.toLowerCase();
      result = result.filter(item =>
        (item.khach_hang?.ho_ten && item.khach_hang.ho_ten.toLowerCase().includes(search)) ||
        (item.khach_hang?.so_dien_thoai && item.khach_hang.so_dien_thoai.includes(search)) ||
        (item.tin_dang?.tieu_de && item.tin_dang.tieu_de.toLowerCase().includes(search))
      );
    }

    return result;
  }, [appointments, selectedStatus, searchText]);

  // Update appointment status
  const handleUpdateStatus = async (id, status, reason = "") => {
    const actionMap = {
      DA_CHAP_NHAN: "duyệt",
      TU_CHOI: "từ chối",
      DA_HOAN_THANH: "xác nhận khách đã đến xem",
      KHONG_DEN: "đánh dấu khách không đến hẹn",
    };
    const actionText = actionMap[status] || "cập nhật";
    if (!window.confirm(`Bạn có chắc chắn muốn ${actionText} lịch hẹn này không?`)) return;

    try {
      const payload = {
        id: id,
        trang_thai: status
      };

      if (status === "TU_CHOI") {
        payload.ly_do_tu_choi = reason || "Chủ trọ bận lịch hẹn khác";
      }

      const res = await axios.post("http://127.0.0.1:8000/api/lich-hen-xem-phong/update-status", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.status === 1) {
        alert("Cập nhật trạng thái lịch hẹn thành công!");
        loadAppointments();
      } else {
        alert(res.data.message || "Thao tác thất bại.");
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Đã xảy ra lỗi khi cập nhật trạng thái lịch hẹn.");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        
        {/* HEADER NỘI DUNG */}
        <div className="content-header">
          <div className="title-area">
            <h1>Lịch hẹn xem phòng</h1>
            <p>Danh sách khách hàng đăng ký hẹn gặp xem phòng trực tiếp.</p>
          </div>
        </div>

        {/* BỘ LỌC BENTO */}
        <div className="filter-bento">
          <div className="filter-card">
            <span className="filter-label">Trạng thái</span>
            <div className="select-wrapper">
              <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                <option value="ALL">Tất cả trạng thái</option>
                <option value="CHO_XAC_NHAN">Chờ xác nhận</option>
                <option value="DA_CHAP_NHAN">Đã duyệt (Chờ xem)</option>
                <option value="DA_HOAN_THANH">Đã đến xem</option>
                <option value="KHONG_DEN">Khách không đến</option>
                <option value="TU_CHOI">Từ chối</option>
                <option value="DA_HUY">Đã hủy</option>
              </select>
            </div>
          </div>

          <div className="filter-card">
            <span className="filter-label">Thời gian</span>
            <div className="filter-fake-input">
              <i className="fa-solid fa-calendar-day"></i>
              <span>Lọc tự động</span>
            </div>
          </div>

          <div className="filter-card col-span-2">
            <span className="filter-label">Tìm kiếm khách hàng / bài đăng</span>
            <div className="search-box-inner">
              <input 
                type="text" 
                placeholder="Tên, số điện thoại hoặc bài đăng..." 
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* DANH SÁCH LỊCH HẸN */}
        <div className="cards-stack mt-3">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Đang tải...</span>
              </div>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-5 bg-white rounded border">
              <i className="fa-solid fa-calendar-xmark text-muted fs-1 mb-3"></i>
              <p className="text-secondary fw-medium">Không tìm thấy lịch hẹn nào phù hợp.</p>
            </div>
          ) : (
            filteredAppointments.map((item) => {
              // Custom initials helper
              const nameInitials = item.khach_hang?.ho_ten
                ? item.khach_hang.ho_ten.split(" ").slice(-2).map(n => n[0]).join("").toUpperCase()
                : "KH";

              const thoiGian = new Date(item.thoi_gian_hen);
              const formattedTime = thoiGian.toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' }) + " - " + thoiGian.toLocaleDateString("vi-VN");
              const isTimeReached = nowMs >= thoiGian.getTime();

              return (
                <div key={item.id} className="item-card mb-3">
                  <div className="card-inner">
                    
                    {/* 1. Thông tin khách hàng */}
                    <div className="user-profile">
                      <div className="avatar">{nameInitials}</div>
                      <div className="user-details">
                        <h3>{item.khach_hang?.ho_ten || "Khách thuê"}</h3>
                        <div className="meta-row">
                          <span><i className="fa-solid fa-phone"></i> {item.khach_hang?.so_dien_thoai || "Chưa có SĐT"}</span>
                          <span><i className="fa-solid fa-envelope"></i> {item.khach_hang?.email || "Chưa có Email"}</span>
                        </div>
                        <div className="room-meta mt-1 small text-secondary">
                          <i className="fa-solid fa-house-user text-primary me-1"></i>
                          <b>Phòng muốn xem:</b> {item.tin_dang?.tieu_de || "Bài đăng trọ"}
                        </div>
                        {item.loi_nhan && (
                          <div className="user-note mt-2 p-2 bg-light rounded text-muted" style={{ fontSize: "13px" }}>
                            <strong>Lời nhắn:</strong> {item.loi_nhan}
                          </div>
                        )}
                        {item.ly_do_tu_choi && (
                          <div className="user-note mt-2 p-2 bg-danger-subtle text-danger rounded" style={{ fontSize: "13px" }}>
                            <strong>Lý do từ chối:</strong> {item.ly_do_tu_choi}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 2. Khối thời gian & Trạng thái */}
                    <div className="time-status">
                      <div className="time-badge blue-text">
                        <i className="fa-solid fa-clock"></i>
                        <span>{formattedTime}</span>
                      </div>
                      
                      {item.trang_thai === "CHO_XAC_NHAN" && (
                        <span className="status-pill pill-warning">Chờ xác nhận</span>
                      )}
                      {item.trang_thai === "DA_CHAP_NHAN" && (
                        <span className="status-pill pill-success">Đã duyệt</span>
                      )}
                      {item.trang_thai === "TU_CHOI" && (
                        <span className="status-pill pill-danger">Từ chối</span>
                      )}
                      {item.trang_thai === "DA_HUY" && (
                        <span className="status-pill pill-secondary">Đã hủy</span>
                      )}
                      {item.trang_thai === "DA_HOAN_THANH" && (
                        <span className="status-pill pill-info">Đã đến xem</span>
                      )}
                      {item.trang_thai === "KHONG_DEN" && (
                        <span className="status-pill pill-danger">Khách không đến</span>
                      )}
                    </div>

                    {/* 3. KHỐI THAO TÁC (ACTION BUTTONS) */}
                    <div className="card-actions">
                      {item.trang_thai === "CHO_XAC_NHAN" && (
                        <>
                          {item.phong_tro?.trang_thai === "HET_PHONG" ? (
                            <span className="badge bg-danger-subtle text-danger px-2 py-1">
                              <i className="fa-solid fa-triangle-exclamation me-1"></i>
                              Phòng đã đủ người
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleUpdateStatus(item.id, "DA_CHAP_NHAN")}
                              className="btn-action btn-approve" 
                              title="Duyệt lịch hẹn"
                            >
                              <i className="fa-solid fa-check"></i> Duyệt lịch
                            </button>
                          )}
                          
                          <button 
                            onClick={() => {
                              const defaultReason = item.phong_tro?.trang_thai === "HET_PHONG" ? "Phòng đã đủ người" : "";
                              const reason = window.prompt("Nhập lý do từ chối lịch hẹn:", defaultReason);
                              if (reason !== null) {
                                handleUpdateStatus(item.id, "TU_CHOI", reason);
                              }
                            }}
                            className="btn-action btn-reject" 
                            title="Từ chối lịch hẹn"
                          >
                            <i className="fa-solid fa-xmark"></i> Từ chối
                          </button>
                        </>
                      )}

                      {item.trang_thai === "DA_CHAP_NHAN" && (
                        <div className="d-flex flex-column align-items-end gap-1">
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              onClick={() => handleUpdateStatus(item.id, "DA_HOAN_THANH")}
                              className="btn-action btn-approve"
                              disabled={!isTimeReached}
                              style={!isTimeReached ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                              title={isTimeReached ? "Xác nhận khách đã đến xem phòng" : "Chỉ xác nhận được khi đã tới giờ hẹn"}
                            >
                              <i className="fa-solid fa-user-check"></i> Đã đến xem
                            </button>

                            <button
                              onClick={() => handleUpdateStatus(item.id, "KHONG_DEN")}
                              className="btn-action btn-reject"
                              disabled={!isTimeReached}
                              style={!isTimeReached ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                              title={isTimeReached ? "Đánh dấu khách không tới xem" : "Chỉ xác nhận được khi đã tới giờ hẹn"}
                            >
                              <i className="fa-solid fa-user-xmark"></i> Khách không đến
                            </button>
                          </div>
                          {!isTimeReached && (
                            <small className="text-muted" style={{ fontSize: "11px" }}>
                              Mở xác nhận sau giờ hẹn ({formattedTime})
                            </small>
                          )}
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}