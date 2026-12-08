import { useMemo, useState } from "react";
import "./XemThongBao&PhanHoiKH.css";

const initialItems = [
  {
    id: 1,
    type: "feedback",
    category: "Phản hồi khách thuê",
    status: "pending",
    unread: true,
    name: "Lê Hoàng Nam",
    room: "Phòng 201",
    initials: "LN",
    title: "Đánh giá dịch vụ và góp ý",
    message:
      "Phòng cực kỳ thoáng mát, điện nước có công tơ rõ ràng từng phòng nên rất yên tâm. Bác Hùng chủ nhà rất xởi lởi, hỗ trợ nhiệt tình.",
    location: "K382 Tôn Đức Thắng",
    date: "08:45 • Hôm nay",
    rating: 5,
    reply: "",
  },
  {
    id: 2,
    type: "feedback",
    category: "Góp ý cơ sở vật chất",
    status: "replied",
    unread: false,
    name: "Mai Thị Thùy",
    room: "Phòng 203",
    initials: "MT",
    title: "Wifi tầng 2 chập chờn",
    message:
      "Bộ phát Wifi tầng 2 bị chập chờn khi các bạn học online buổi tối.",
    location: "K382 Tôn Đức Thắng",
    date: "24/02/2026",
    reply: "Bác đã thay router mới, cháu kiểm tra lại giúp bác nhé!",
  },
  {
    id: 3,
    type: "appointment",
    category: "Thông báo lịch hẹn",
    status: "unread",
    unread: true,
    name: "Nguyễn Văn An",
    room: "Phòng Studio P.102",
    initials: "NA",
    title: "Khách đặt lịch xem phòng",
    message: "Thời gian hẹn: 15:30 hôm nay • SĐT: 0905.***.892",
    location: "Nhà trọ Thảo Điền",
    date: "10:15 • Hôm nay",
  },
  {
    id: 4,
    type: "system",
    category: "Thông báo hệ thống",
    status: "read",
    unread: false,
    name: "Ban quản trị",
    room: "Thông tin chung",
    initials: "HQ",
    title: "Quy chế PCCC và hướng dẫn đăng ký tạm trú",
    message:
      "Cẩm nang đăng ký tạm trú qua Cổng Dịch vụ công quốc gia dành cho người thuê trọ.",
    location: "PHONGTRO HQC",
    date: "25/02/2026",
  },
];

const filters = [
  { value: "all", label: "Tất cả" },
  { value: "feedback", label: "Phản hồi khách" },
  { value: "appointment", label: "Lịch hẹn" },
  { value: "system", label: "Hệ thống" },
];

const quickReplies = [
  "Cảm ơn cháu đã chia sẻ. Bác sẽ ghi nhận và hỗ trợ sớm nhé!",
  "Bác đã tiếp nhận góp ý và sẽ kiểm tra, khắc phục trong hôm nay.",
];

export default function XemThongBaoPhanHoiKH() {
  const [items, setItems] = useState(initialItems);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialItems[0].id);
  const [reply, setReply] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [replyError, setReplyError] = useState("");

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("vi");

    return items.filter((item) => {
      const matchesFilter =
        activeFilter === "all" || item.type === activeFilter;
      const searchableText =
        `${item.name} ${item.room} ${item.title} ${item.message}`.toLocaleLowerCase(
          "vi",
        );

      return matchesFilter && searchableText.includes(normalizedSearch);
    });
  }, [activeFilter, items, search]);

  const selectedItem = items.find((item) => item.id === selectedId);
  const pendingCount = items.filter(
    (item) => item.type === "feedback" && item.status === "pending",
  ).length;

  const selectItem = (item) => {
    setSelectedId(item.id);
    setReply(item.reply || "");
    setSuccessMessage("");
    setReplyError("");
    setItems((currentItems) =>
      currentItems.map((currentItem) =>
        currentItem.id === item.id
          ? { ...currentItem, unread: false }
          : currentItem,
      ),
    );
  };

  const handleReplySubmit = (event) => {
    event.preventDefault();
    const message = reply.trim();
    if (!message) {
      setReplyError("Vui lòng nhập nội dung phản hồi.");
      return;
    }
    if (!selectedItem || selectedItem.type !== "feedback") return;

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === selectedItem.id
          ? { ...item, reply: message, status: "replied" }
          : item,
      ),
    );
    setReplyError("");
    setSuccessMessage("Đã lưu phản hồi mẫu trên giao diện.");
  };

  return (
    <main className="notification-page">
      <div className="notification-container">
        <div className="notification-breadcrumb">
          <span>Chủ trọ</span>
          <i className="bx bx-chevron-right" aria-hidden="true" />
          <strong>Thông báo &amp; phản hồi khách hàng</strong>
        </div>

        <header className="notification-heading">
          <div>
            <span className="notification-eyebrow">KÊNH CHĂM SÓC KHÁCH THUÊ</span>
            <h1>Thông báo &amp; phản hồi</h1>
            <p>
              Theo dõi lịch hẹn, thông báo và trao đổi với khách thuê của bạn.
            </p>
          </div>
          <div className="notification-pending">
            <span className="notification-pending-dot" />
            {pendingCount} phản hồi cần xử lý
          </div>
        </header>

        <div className="notification-demo-note" role="status">
          <i className="bx bx-info-circle" aria-hidden="true" />
          Đây là dữ liệu minh họa ở phía client; hiện chưa kết nối API thông báo.
        </div>

        <section className="notification-stats" aria-label="Tổng quan thông báo">
          <article className="notification-stat-card">
            <span className="notification-stat-icon blue">
              <i className="bx bx-bell" aria-hidden="true" />
            </span>
            <div>
              <span>Tổng mục</span>
              <strong>{items.length}</strong>
            </div>
          </article>
          <article className="notification-stat-card">
            <span className="notification-stat-icon amber">
              <i className="bx bx-message-rounded-dots" aria-hidden="true" />
            </span>
            <div>
              <span>Chờ phản hồi</span>
              <strong>{pendingCount}</strong>
            </div>
          </article>
          <article className="notification-stat-card">
            <span className="notification-stat-icon green">
              <i className="bx bx-calendar-check" aria-hidden="true" />
            </span>
            <div>
              <span>Lịch hẹn mới</span>
              <strong>
                {items.filter(
                  (item) => item.type === "appointment" && item.unread,
                ).length}
              </strong>
            </div>
          </article>
        </section>

        <section className="notification-workspace">
          <div className="notification-list-panel">
            <div className="notification-list-heading">
              <div>
                <h2>Hộp thư</h2>
                <span>{filteredItems.length} mục hiển thị</span>
              </div>
              <i className="bx bx-inbox" aria-hidden="true" />
            </div>

            <label className="notification-search">
              <i className="bx bx-search" aria-hidden="true" />
              <input
                type="search"
                placeholder="Tìm tên, phòng hoặc nội dung..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <div className="notification-filters" aria-label="Lọc thông báo">
              {filters.map((filter) => (
                <button
                  aria-pressed={activeFilter === filter.value}
                  className={
                    activeFilter === filter.value ? "is-active" : undefined
                  }
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="notification-items">
              {filteredItems.length === 0 ? (
                <div className="notification-empty">
                  <i className="bx bx-message-square-x" aria-hidden="true" />
                  <strong>Không tìm thấy thông báo</strong>
                  <span>Thử đổi từ khóa hoặc bộ lọc.</span>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <button
                    aria-current={selectedId === item.id ? "true" : undefined}
                    className={`notification-item ${
                      selectedId === item.id ? "is-selected" : ""
                    }`}
                    key={item.id}
                    onClick={() => selectItem(item)}
                    type="button"
                  >
                    <span className={`notification-avatar ${item.type}`}>
                      {item.initials}
                    </span>
                    <span className="notification-item-content">
                      <span className="notification-item-topline">
                        <strong>{item.name}</strong>
                        {item.unread && (
                          <span className="notification-unread-dot" />
                        )}
                      </span>
                      <span className="notification-item-title">
                        {item.title}
                      </span>
                      <span className="notification-item-message">
                        {item.message}
                      </span>
                      <span className="notification-item-meta">
                        <span>{item.category}</span>
                        <span>{item.date}</span>
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="notification-detail-panel">
            {selectedItem ? (
              <>
                <div className="notification-detail-heading">
                  <div>
                    <span className="notification-eyebrow">
                      {selectedItem.category}
                    </span>
                    <h2>{selectedItem.title}</h2>
                  </div>
                  <span
                    className={`notification-status ${
                      selectedItem.status === "pending" ? "pending" : "done"
                    }`}
                  >
                    {selectedItem.status === "pending"
                      ? "Chờ phản hồi"
                      : selectedItem.type === "feedback"
                        ? "Đã phản hồi"
                        : "Đã tiếp nhận"}
                  </span>
                </div>

                <div className="notification-sender">
                  <span className={`notification-avatar ${selectedItem.type}`}>
                    {selectedItem.initials}
                  </span>
                  <div>
                    <strong>{selectedItem.name}</strong>
                    <span>
                      {selectedItem.room} · {selectedItem.location}
                    </span>
                  </div>
                  <time>{selectedItem.date}</time>
                </div>

                {selectedItem.rating && (
                  <div className="notification-rating" aria-label="Đánh giá 5 trên 5">
                    <span aria-hidden="true">★★★★★</span>
                    <strong>{selectedItem.rating}.0</strong>
                    <span>Đánh giá dịch vụ</span>
                  </div>
                )}

                <div className="notification-message-card">
                  <span>NỘI DUNG</span>
                  <p>{selectedItem.message}</p>
                </div>

                {selectedItem.type === "feedback" ? (
                  <form
                    className="notification-reply-form"
                    onSubmit={handleReplySubmit}
                  >
                    <label htmlFor="notification-reply">Phản hồi khách thuê</label>
                    <div className="notification-quick-replies">
                      {quickReplies.map((message, index) => (
                        <button
                          key={message}
                          onClick={() => {
                            setReply(message);
                            setReplyError("");
                          }}
                          type="button"
                        >
                          {index === 0 ? "Gửi lời cảm ơn" : "Báo đã tiếp nhận"}
                        </button>
                      ))}
                    </div>
                    <textarea
                      id="notification-reply"
                      onChange={(event) => {
                        setReply(event.target.value);
                        setReplyError("");
                      }}
                      placeholder="Nhập nội dung phản hồi..."
                      required
                      rows={5}
                      value={reply}
                    />
                    {replyError && (
                      <p className="notification-error" role="alert">
                        {replyError}
                      </p>
                    )}
                    {successMessage && (
                      <p className="notification-success" role="status">
                        <i className="bx bx-check-circle" aria-hidden="true" />
                        {successMessage}
                      </p>
                    )}
                    <div className="notification-reply-footer">
                      <span>
                        <i className="bx bx-info-circle" aria-hidden="true" />
                        Lưu minh họa trên giao diện, chưa gửi tới khách.
                      </span>
                      <button type="submit">
                        <i className="bx bx-send" aria-hidden="true" />
                        Lưu phản hồi mẫu
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="notification-readonly-note">
                    <i className="bx bx-bell" aria-hidden="true" />
                    <span>
                      Đây là mục thông tin mẫu. Tác vụ xác nhận lịch hẹn sẽ được
                      bổ sung khi kết nối API tương ứng.
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="notification-empty notification-detail-empty">
                <i className="bx bx-message-square-detail" aria-hidden="true" />
                <strong>Chọn một mục trong hộp thư</strong>
                <span>Nội dung chi tiết sẽ hiển thị tại đây.</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
