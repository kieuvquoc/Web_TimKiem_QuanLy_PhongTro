import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function DanhSachLichHen() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintTitle, setComplaintTitle] = useState("");
  const [complaintContent, setComplaintContent] = useState("");
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [complaintMsg, setComplaintMsg] = useState("");
  const [complaintErr, setComplaintErr] = useState("");
  const [supportTickets, setSupportTickets] = useState([]);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const loadAppointments = useCallback(() => {
    if (!token) return;
    setLoading(true);
    axios
      .get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1) {
          setAppointments(res.data.data || []);
        }
      })
      .catch((err) => console.error("Lỗi lấy danh sách lịch hẹn:", err))
      .finally(() => setLoading(false));
  }, [token]);

  const loadSupportTickets = useCallback(() => {
    if (!token) return;
    axios
      .get("http://127.0.0.1:8000/api/phieu-ho-tro", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1 && Array.isArray(res.data.data)) {
          setSupportTickets(res.data.data);
        }
      })
      .catch((err) => console.error("Lỗi lấy danh sách phiếu hỗ trợ:", err));
  }, [token]);

  useEffect(() => {
    loadAppointments();
    loadSupportTickets();
  }, [loadAppointments, loadSupportTickets]);

  const handleCancelAppointment = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy lịch hẹn này không?")) return;
    try {
      const res = await axios.post(
        "http://127.0.0.1:8000/api/lich-hen-xem-phong/update-status",
        { id, trang_thai: "DA_HUY" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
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
    const statusText =
      item.trang_thai === "KHONG_DEN"
        ? "Chủ trọ đánh dấu không đến sai sự thật"
        : "Chủ trọ không liên lạc được / Bom hẹn";
    setComplaintTarget(item);
    setComplaintTitle(
      `Khiếu nại lịch hẹn #${item.id}: ${item.tin_dang?.tieu_de || "Phòng trọ"}`
    );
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
      const res = await axios.post(
        "http://127.0.0.1:8000/api/phieu-ho-tro",
        {
          tieu_de: complaintTitle.trim(),
          noi_dung: complaintContent.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.status === 1) {
        setComplaintMsg("Đã gửi khiếu nại lên ban quản trị thành công!");
        setComplaintTarget(null);
        loadSupportTickets();
      } else {
        setComplaintErr(res.data.message || "Gửi khiếu nại thất bại.");
      }
    } catch (err) {
      setComplaintErr(
        err.response?.data?.message || "Đã xảy ra lỗi khi gửi khiếu nại."
      );
    } finally {
      setComplaintLoading(false);
    }
  };

  const actionBtnClass =
    "btn btn-sm d-inline-flex align-items-center justify-content-center gap-1 text-nowrap rounded-pill fw-semibold px-3 py-1";

  return (
    <div className="container py-4">
      <div className="card border-0 shadow-sm rounded-4 p-4">
        <div className="mb-3">
          <h4 className="fw-bold mb-1">Danh sách lịch hẹn xem phòng</h4>
          <p className="text-muted small mb-0">
            Theo dõi lịch hẹn xem phòng, báo cáo tin đăng vi phạm sau khi xem hoặc khiếu nại nếu chủ trọ bom hẹn
          </p>
        </div>

        {complaintMsg && (
          <div className="alert alert-success py-2 small">
            <i className="fa-solid fa-circle-check me-2"></i>
            {complaintMsg}
          </div>
        )}

        {loading ? (
          <div className="text-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Đang tải danh sách lịch hẹn...
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-5 bg-light rounded border text-muted">
            <i className="fa-solid fa-calendar-xmark fs-3 mb-2"></i>
            <p className="small mb-0">Bạn chưa có lịch hẹn xem phòng nào.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle" style={{ fontSize: "14px" }}>
              <thead>
                <tr>
                  <th>Bài đăng phòng</th>
                  <th>Thời gian hẹn</th>
                  <th>Lời nhắn</th>
                  <th>Trạng thái</th>
                  <th className="text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item) => {
                  const apptTime = item.thoi_gian_hen
                    ? new Date(item.thoi_gian_hen).getTime()
                    : 0;
                  const isPastTime = apptTime > 0 && nowMs >= apptTime;
                  const isOverdue24h =
                    apptTime > 0 && nowMs >= apptTime + 24 * 60 * 60 * 1000;
                  const hasReport = Boolean(item.bao_cao_vi_pham);

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="fw-bold">
                          [Mã tin: {item.tin_dang_id}]{" "}
                          {item.tin_dang?.tieu_de || "Phòng trọ"}
                        </div>
                        <small className="text-muted">
                          {item.tin_dang?.dia_chi_chi_tiet}
                        </small>
                      </td>
                      <td className="text-nowrap">
                        <div>
                          {new Date(item.thoi_gian_hen).toLocaleDateString("vi-VN")}
                        </div>
                        <small className="text-muted">
                          {new Date(item.thoi_gian_hen).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </small>
                      </td>
                      <td
                        style={{
                          maxWidth: "200px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.loi_nhan || "Không có lời nhắn"}
                      </td>
                      <td>
                        {item.trang_thai === "CHO_XAC_NHAN" && (
                          <span className="badge bg-warning text-dark">
                            Chờ xác nhận
                          </span>
                        )}
                        {item.trang_thai === "DA_CHAP_NHAN" && (
                          <div>
                            <span className="badge bg-success">Đã duyệt</span>
                            {isOverdue24h && (
                              <div
                                className="text-danger small mt-1"
                                style={{ fontSize: "11px" }}
                              >
                                Quá 24h chưa xác nhận
                              </div>
                            )}
                          </div>
                        )}
                        {item.trang_thai === "TU_CHOI" && (
                          <div>
                            <span
                              className="badge bg-danger"
                              title={`Lý do: ${item.ly_do_tu_choi}`}
                            >
                              Từ chối
                            </span>
                            {item.ly_do_tu_choi && (
                              <div
                                className="text-danger small mt-1"
                                style={{ fontSize: "11px" }}
                              >
                                {item.ly_do_tu_choi}
                              </div>
                            )}
                          </div>
                        )}
                        {item.trang_thai === "DA_HUY" && (
                          <span className="badge bg-secondary">Đã hủy</span>
                        )}
                        {item.trang_thai === "DA_HOAN_THANH" && (
                          <span className="badge bg-primary">Đã đến xem</span>
                        )}
                        {item.trang_thai === "KHONG_DEN" && (
                          <span className="badge bg-dark">Không đến hẹn</span>
                        )}
                      </td>
                      <td className="text-center">
                        <div className="d-flex flex-wrap justify-content-center gap-2">
                          {(item.trang_thai === "CHO_XAC_NHAN" ||
                            (item.trang_thai === "DA_CHAP_NHAN" && !isPastTime)) && (
                            <button
                              onClick={() => handleCancelAppointment(item.id)}
                              className={`${actionBtnClass} btn-outline-danger`}
                              style={{ fontSize: "12px" }}
                            >
                              <i className="fa-solid fa-xmark"></i>
                              <span>Hủy lịch</span>
                            </button>
                          )}

                          {item.trang_thai === "DA_HOAN_THANH" && !hasReport && (
                            <button
                              onClick={() =>
                                navigate("/bao-cao-vi-pham", {
                                  state: { appointment: item },
                                })
                              }
                              className={`${actionBtnClass} btn-danger`}
                              style={{ fontSize: "12px" }}
                            >
                              <i className="fa-solid fa-flag"></i>
                              <span>Báo cáo</span>
                            </button>
                          )}

                          {item.trang_thai === "DA_CHAP_NHAN" &&
                            isOverdue24h &&
                            !hasReport && (
                              <button
                                onClick={() =>
                                  navigate("/bao-cao-vi-pham", {
                                    state: {
                                      appointment: item,
                                      defaultReason: "CHU_TRO_BOM_HEN",
                                    },
                                  })
                                }
                                className={`${actionBtnClass} btn-danger`}
                                style={{ fontSize: "12px" }}
                                title="Chủ trọ không phản hồi sau 24 giờ kể từ giờ hẹn"
                              >
                                <i className="fa-solid fa-flag"></i>
                                <span>Báo cáo bom hẹn</span>
                              </button>
                            )}

                          {hasReport && (
                            <span
                              className="badge bg-light text-secondary border d-inline-flex align-items-center gap-1 px-2 py-1"
                              style={{ fontSize: "12px" }}
                            >
                              <i className="fa-solid fa-check text-success"></i>
                              <span>Đã báo cáo</span>
                            </span>
                          )}

                          {(item.trang_thai === "KHONG_DEN" ||
                            (item.trang_thai === "DA_CHAP_NHAN" && isPastTime)) && (
                            <button
                              onClick={() => openComplaintModal(item)}
                              className={`${actionBtnClass} btn-outline-warning text-dark`}
                              style={{ fontSize: "12px" }}
                              title="Gửi phiếu khiếu nại lên Admin nếu chủ trọ bom hẹn hoặc đánh dấu sai"
                            >
                              <i className="fa-solid fa-headset"></i>
                              <span>Khiếu nại</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {complaintTarget && (
          <form onSubmit={handleSubmitComplaint} className="p-3 border rounded bg-light mt-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0 fw-bold text-danger">
                <i className="fa-solid fa-headset me-2"></i>
                Gửi phiếu khiếu nại / hỗ trợ cho lịch hẹn #{complaintTarget.id}
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setComplaintTarget(null)}
              >
                Đóng
              </button>
            </div>

            {complaintErr && (
              <div className="alert alert-danger py-2 small">{complaintErr}</div>
            )}

            <div className="mb-2">
              <label className="form-label small fw-bold">Tiêu đề</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={complaintTitle}
                onChange={(e) => setComplaintTitle(e.target.value)}
                required
              />
            </div>

            <div className="mb-2">
              <label className="form-label small fw-bold">
                Nội dung khiếu nại chi tiết
              </label>
              <textarea
                rows="4"
                className="form-control form-control-sm"
                value={complaintContent}
                onChange={(e) => setComplaintContent(e.target.value)}
                placeholder="Mô tả rõ việc chủ trọ không nghe máy, không có mặt hoặc đánh dấu không đến sai sự thật..."
                required
              />
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="submit"
                className="btn btn-warning btn-sm fw-bold"
                disabled={complaintLoading}
              >
                {complaintLoading ? "Đang gửi..." : "Gửi khiếu nại lên Admin"}
              </button>
            </div>
          </form>
        )}

        {supportTickets.length > 0 && (
          <div className="mt-4 pt-3 border-top">
            <h6 className="fw-bold mb-2">
              <i className="fa-solid fa-ticket me-2 text-primary"></i>
              Phiếu khiếu nại / hỗ trợ đã gửi ({supportTickets.length})
            </h6>
            <div className="d-flex flex-column gap-2">
              {supportTickets.slice(0, 5).map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-3 border rounded bg-light d-flex justify-content-between align-items-start gap-3"
                >
                  <div>
                    <div className="fw-semibold small">{ticket.tieu_de}</div>
                    <div className="text-muted" style={{ fontSize: "12px" }}>
                      {ticket.tao_luc
                        ? new Date(ticket.tao_luc).toLocaleString("vi-VN")
                        : ""}
                    </div>
                    {ticket.phan_hoi && (
                      <div className="mt-2 p-2 bg-white border rounded small">
                        <span className="fw-semibold text-primary">Phản hồi từ Admin: </span>
                        {ticket.phan_hoi}
                      </div>
                    )}
                  </div>
                  <span
                    className={`badge text-nowrap ${
                      ticket.trang_thai === "DA_DONG"
                        ? "bg-success"
                        : ticket.trang_thai === "DANG_XU_LY"
                          ? "bg-info text-dark"
                          : "bg-warning text-dark"
                    }`}
                  >
                    {ticket.trang_thai === "DA_DONG"
                      ? "Đã giải quyết"
                      : ticket.trang_thai === "DANG_XU_LY"
                        ? "Đang xử lý"
                        : "Chờ xử lý"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
