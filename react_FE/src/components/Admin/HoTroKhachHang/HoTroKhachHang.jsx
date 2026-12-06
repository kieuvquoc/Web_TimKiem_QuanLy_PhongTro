import { useState, useEffect } from "react";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api";

const STATUS_MAP = {
  MOI: { label: "Chờ xử lý", badge: "bg-warning text-dark" },
  DANG_XU_LY: { label: "Đang xử lý", badge: "bg-info text-dark" },
  DA_DONG: { label: "Đã giải quyết", badge: "bg-success" },
};

const ROLE_MAP = {
  KHACH_HANG: "Khách thuê",
  CHU_TRO: "Chủ trọ",
  ADMIN: "Quản trị viên",
};

const formatTicketCode = (id) => `#HT-${String(id).padStart(3, "0")}`;

const formatDateTime = (dateStr) => {
  if (!dateStr) return "Chưa cập nhật";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function HoTroKhachHang() {
  const token = localStorage.getItem("token");

  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [replyText, setReplyText] = useState("");
  const [repliesMap, setRepliesMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  // Lấy danh sách phiếu hỗ trợ từ BE
  const loadTickets = (preferId = null) => {
    if (!token) return;
    setLoading(true);
    axios
      .get(`${API_BASE}/phieu-ho-tro`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1) {
          const list = Array.isArray(res.data.data) ? res.data.data : [];
          setTickets(list);
          if (list.length > 0) {
            const targetId = preferId ?? selectedId;
            const found = list.find((t) => Number(t.id) === Number(targetId));
            setSelectedId(found ? found.id : list[0].id);
          } else {
            setSelectedId(null);
          }
        }
      })
      .catch((err) => {
        console.error("Lỗi lấy danh sách phiếu hỗ trợ:", err);
        setNotice({
          type: "danger",
          text: "Không thể tải danh sách phiếu hỗ trợ từ máy chủ.",
        });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!token) return;
    let isMounted = true;

    axios
      .get(`${API_BASE}/phieu-ho-tro`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (!isMounted) return;
        if (res.data.status === 1) {
          const list = Array.isArray(res.data.data) ? res.data.data : [];
          setTickets(list);
          if (list.length > 0) {
            setSelectedId(list[0].id);
          }
        }
      })
      .catch((err) => {
        console.error("Lỗi lấy danh sách phiếu hỗ trợ:", err);
        if (isMounted) {
          setNotice({
            type: "danger",
            text: "Không thể tải danh sách phiếu hỗ trợ từ máy chủ.",
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Lọc theo trạng thái & từ khóa tìm kiếm
  const filteredTickets = tickets.filter((item) => {
    const matchesStatus =
      statusFilter === "ALL" || item.trang_thai === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return matchesStatus;

    const code = formatTicketCode(item.id).toLowerCase();
    const senderName = (item.user?.ho_ten || "").toLowerCase();
    const email = (item.user?.email || "").toLowerCase();
    const subject = (item.tieu_de || "").toLowerCase();
    const content = (item.noi_dung || "").toLowerCase();

    const matchesQuery =
      code.includes(q) ||
      String(item.id).includes(q) ||
      senderName.includes(q) ||
      email.includes(q) ||
      subject.includes(q) ||
      content.includes(q);

    return matchesStatus && matchesQuery;
  });

  const selectedTicket =
    tickets.find((item) => Number(item.id) === Number(selectedId)) ||
    filteredTickets[0] ||
    null;

  const handleSelectTicket = (ticket) => {
    setSelectedId(ticket.id);
    setReplyText(repliesMap[ticket.id] || "");
    setNotice({ type: "", text: "" });
  };

  // Cập nhật trạng thái phiếu hỗ trợ qua BE
  const handleStatusChange = async (id, newStatus) => {
    if (!token) return;
    setSubmitting(true);
    setNotice({ type: "", text: "" });

    try {
      const res = await axios.post(
        `${API_BASE}/phieu-ho-tro/update-status`,
        { id, trang_thai: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.status === 1) {
        setTickets((prev) =>
          prev.map((item) =>
            Number(item.id) === Number(id)
              ? { ...item, trang_thai: newStatus }
              : item
          )
        );
        const statusLabel = STATUS_MAP[newStatus]?.label || newStatus;
        setNotice({
          type: "primary",
          text: `Đã cập nhật trạng thái phiếu ${formatTicketCode(id)} sang "${statusLabel}".`,
        });
      } else {
        setNotice({
          type: "danger",
          text: res.data.message || "Cập nhật trạng thái thất bại.",
        });
      }
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái phiếu hỗ trợ:", err);
      setNotice({
        type: "danger",
        text:
          err.response?.data?.message ||
          "Đã xảy ra lỗi khi cập nhật trạng thái phiếu hỗ trợ.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Lưu phản hồi và tự chuyển trạng thái MOI -> DANG_XU_LY trên BE
  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!selectedTicket || !token) return;

    const trimmed = replyText.trim();
    if (!trimmed) {
      setNotice({
        type: "warning",
        text: "Vui lòng nhập nội dung phản hồi trước khi gửi.",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (selectedTicket.trang_thai === "MOI") {
        const res = await axios.post(
          `${API_BASE}/phieu-ho-tro/update-status`,
          { id: selectedTicket.id, trang_thai: "DANG_XU_LY" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.status === 1) {
          setTickets((prev) =>
            prev.map((item) =>
              Number(item.id) === Number(selectedTicket.id)
                ? { ...item, trang_thai: "DANG_XU_LY" }
                : item
            )
          );
        }
      }

      setRepliesMap((prev) => ({
        ...prev,
        [selectedTicket.id]: trimmed,
      }));
      setNotice({
        type: "primary",
        text: `Đã ghi nhận phản hồi cho phiếu ${formatTicketCode(selectedTicket.id)}.`,
      });
    } catch (err) {
      console.error("Lỗi xử lý phản hồi phiếu hỗ trợ:", err);
      setNotice({
        type: "danger",
        text:
          err.response?.data?.message ||
          "Đã xảy ra lỗi khi cập nhật phiếu hỗ trợ.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Thống kê nhanh
  const stats = {
    total: tickets.length,
    pending: tickets.filter((t) => t.trang_thai === "MOI").length,
    processing: tickets.filter((t) => t.trang_thai === "DANG_XU_LY").length,
    resolved: tickets.filter((t) => t.trang_thai === "DA_DONG").length,
  };

  return (
    <div className="container-fluid py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="mb-1 fw-bold">Hỗ trợ khách hàng</h4>
          <p className="text-muted mb-0 small">
            Tiếp nhận, theo dõi trạng thái và phản hồi yêu cầu hỗ trợ từ người
            dùng
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => loadTickets()}
          disabled={loading}
        >
          <i
            className={`fa-solid fa-rotate-right me-1 ${loading ? "fa-spin" : ""}`}
          ></i>
          Làm mới
        </button>
      </div>

      {/* Thống kê nhanh */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body py-3">
              <div className="text-muted small">Tổng yêu cầu</div>
              <div className="fs-4 fw-bold">{stats.total}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body py-3">
              <div className="text-muted small">Chờ xử lý</div>
              <div className="fs-4 fw-bold text-warning">{stats.pending}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body py-3">
              <div className="text-muted small">Đang xử lý</div>
              <div className="fs-4 fw-bold text-info">{stats.processing}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body py-3">
              <div className="text-muted small">Đã giải quyết</div>
              <div className="fs-4 fw-bold text-success">{stats.resolved}</div>
            </div>
          </div>
        </div>
      </div>

      {notice.text && (
        <div
          className={`alert alert-${notice.type || "primary"} py-2 px-3 small mb-3`}
          role="alert"
        >
          {notice.text}
        </div>
      )}

      {/* Bộ lọc & tìm kiếm */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body py-2">
          <div className="row g-2 align-items-center">
            <div className="col-md-6">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Tìm theo mã phiếu, người gửi, tiêu đề, nội dung..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="MOI">Chờ xử lý</option>
                <option value="DANG_XU_LY">Đang xử lý</option>
                <option value="DA_DONG">Đã giải quyết</option>
              </select>
            </div>
            <div className="col-md-3 text-md-end small text-muted">
              Hiển thị {filteredTickets.length} / {tickets.length} phiếu
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách & Chi tiết phiếu */}
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small">
                  <tr>
                    <th>Mã</th>
                    <th>Người gửi</th>
                    <th>Tiêu đề</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="text-center py-4">
                        <div
                          className="spinner-border spinner-border-sm text-primary me-2"
                          role="status"
                        ></div>
                        <span className="text-muted small">
                          Đang tải danh sách phiếu hỗ trợ...
                        </span>
                      </td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-4 text-muted">
                        Không có phiếu hỗ trợ nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((ticket) => {
                      const activeRow =
                        Number(selectedTicket?.id) === Number(ticket.id);
                      const statusInfo = STATUS_MAP[ticket.trang_thai] || {
                        label: ticket.trang_thai,
                        badge: "bg-secondary",
                      };
                      const roleLabel =
                        ROLE_MAP[ticket.user?.vai_tro] || "Người dùng";

                      return (
                        <tr
                          key={ticket.id}
                          onClick={() => handleSelectTicket(ticket)}
                          style={{ cursor: "pointer" }}
                          className={activeRow ? "table-active" : ""}
                        >
                          <td className="fw-semibold text-nowrap">
                            {formatTicketCode(ticket.id)}
                          </td>
                          <td>
                            <div className="fw-semibold">
                              {ticket.user?.ho_ten || `User #${ticket.user_id}`}
                            </div>
                            <div className="small text-muted">{roleLabel}</div>
                          </td>
                          <td>
                            <div className="fw-medium">{ticket.tieu_de}</div>
                            <div className="small text-muted">
                              {formatDateTime(ticket.tao_luc)}
                            </div>
                          </td>
                          <td className="text-nowrap">
                            <span className={`badge ${statusInfo.badge}`}>
                              {statusInfo.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              {!selectedTicket ? (
                <div className="text-center text-muted py-5">
                  Chọn một phiếu hỗ trợ để xem chi tiết và phản hồi.
                </div>
              ) : (
                <>
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <span className="badge bg-light text-dark border me-2">
                        {formatTicketCode(selectedTicket.id)}
                      </span>
                      <span className="small text-muted">
                        {formatDateTime(selectedTicket.tao_luc)}
                      </span>
                    </div>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={selectedTicket.trang_thai}
                      disabled={submitting}
                      onChange={(e) =>
                        handleStatusChange(selectedTicket.id, e.target.value)
                      }
                    >
                      <option value="MOI">Chờ xử lý</option>
                      <option value="DANG_XU_LY">Đang xử lý</option>
                      <option value="DA_DONG">Đã giải quyết</option>
                    </select>
                  </div>

                  <h5 className="fw-bold mb-2">{selectedTicket.tieu_de}</h5>

                  <div className="small text-muted mb-3">
                    <div>
                      <strong>Người gửi:</strong>{" "}
                      {selectedTicket.user?.ho_ten ||
                        `User #${selectedTicket.user_id}`}{" "}
                      (
                      {ROLE_MAP[selectedTicket.user?.vai_tro] || "Người dùng"})
                    </div>
                    <div>
                      <strong>Email:</strong>{" "}
                      {selectedTicket.user?.email || "Chưa cập nhật"}
                    </div>
                    <div>
                      <strong>Số điện thoại:</strong>{" "}
                      {selectedTicket.user?.so_dien_thoai || "Chưa cập nhật"}
                    </div>
                  </div>

                  <div className="p-3 bg-light rounded mb-3 small">
                    <div className="fw-semibold mb-1">Nội dung yêu cầu:</div>
                    <p className="mb-0" style={{ whiteSpace: "pre-line" }}>
                      {selectedTicket.noi_dung}
                    </p>
                  </div>

                  <form onSubmit={handleSaveReply}>
                    <label className="form-label small fw-semibold">
                      Phản hồi của quản trị viên
                    </label>
                    <textarea
                      rows="4"
                      className="form-control form-control-sm mb-2"
                      placeholder="Nhập nội dung phản hồi cho người dùng..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm w-100"
                      disabled={submitting}
                    >
                      {submitting ? "Đang xử lý..." : "Gửi phản hồi"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
