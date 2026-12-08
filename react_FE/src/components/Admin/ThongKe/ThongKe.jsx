import "./ThongKe.css";

const overview = [
  {
    label: "Tổng người dùng",
    value: "12.450",
    change: "+14,2%",
    icon: "fa-users",
    color: "blue",
  },
  {
    label: "Tin đăng đang hoạt động",
    value: "3.842",
    change: "+8,6%",
    icon: "fa-house",
    color: "green",
  },
  {
    label: "Lịch hẹn tháng này",
    value: "1.286",
    change: "+12,4%",
    icon: "fa-calendar-check",
    color: "orange",
  },
  {
    label: "Báo cáo cần xử lý",
    value: "23",
    change: "Cần chú ý",
    icon: "fa-flag",
    color: "red",
  },
];

const listingStatuses = [
  { label: "Đã duyệt", count: "3.208", percent: 83.5, color: "blue" },
  { label: "Hết phòng", count: "430", percent: 11.2, color: "green" },
  { label: "Vi phạm / khóa", count: "124", percent: 3.2, color: "red" },
  { label: "Chờ duyệt", count: "80", percent: 2.1, color: "orange" },
];

const areas = [
  { name: "Liên Chiểu & Hòa Khánh", listings: "1.480", percent: 38.5 },
  { name: "Ngũ Hành Sơn", listings: "1.020", percent: 26.5 },
  { name: "Hải Châu", listings: "782", percent: 20.3 },
  { name: "Cẩm Lệ & Sơn Trà", listings: "560", percent: 14.7 },
];

const activities = [
  {
    action: "Duyệt tin đăng mới",
    subject: "Phòng Studio KTX Bách Khoa",
    time: "5 phút trước",
    status: "Thành công",
    statusColor: "success",
    icon: "fa-circle-check",
  },
  {
    action: "Tiếp nhận báo cáo",
    subject: "Căn hộ gác lửng View Sông Hàn",
    time: "22 phút trước",
    status: "Đang xác minh",
    statusColor: "warning",
    icon: "fa-triangle-exclamation",
  },
  {
    action: "Xác thực chủ trọ",
    subject: "Khu trọ Hoa Biển",
    time: "45 phút trước",
    status: "Chờ đối chiếu",
    statusColor: "info",
    icon: "fa-user-check",
  },
];

function ThongKe() {
  return (
    <div className="thongke-page">
      <header className="tk-heading">
        <div>
          <div className="tk-eyebrow">TỔNG QUAN HỆ THỐNG</div>
          <h1>Thống kê</h1>
          <p>Theo dõi nhanh tình hình hoạt động của hệ thống phòng trọ.</p>
        </div>
        <span className="tk-sample-badge">
          <i className="fa-solid fa-circle-info" aria-hidden="true" />
          Dữ liệu minh họa
        </span>
      </header>

      <section className="tk-overview" aria-label="Các chỉ số tổng quan">
        {overview.map((item) => (
          <article className="tk-card tk-stat-card" key={item.label}>
            <div className="tk-stat-top">
              <span className="tk-stat-label">{item.label}</span>
              <span className={`tk-stat-icon ${item.color}`} aria-hidden="true">
                <i className={`fa-solid ${item.icon}`} />
              </span>
            </div>
            <div className="tk-stat-value">{item.value}</div>
            <div
              className={`tk-stat-change ${item.color === "red" ? "attention" : ""}`}
            >
              {item.color !== "red" && (
                <i className="fa-solid fa-arrow-trend-up" aria-hidden="true" />
              )}
              {item.change}
              {item.color !== "red" && <span> so với tháng trước</span>}
            </div>
          </article>
        ))}
      </section>

      <section className="tk-content-grid">
        <article className="tk-card tk-chart-card">
          <div className="tk-section-heading">
            <div>
              <h2>Tăng trưởng hệ thống</h2>
              <p>Lượt đăng tin và lịch hẹn trong 6 tháng gần đây</p>
            </div>
            <span className="tk-period">6 tháng gần đây</span>
          </div>

          <div className="tk-chart-legend">
            <span><i className="tk-legend-dot listings" />Tin đăng</span>
            <span><i className="tk-legend-dot appointments" />Lịch hẹn</span>
          </div>
          <div className="tk-chart" role="img" aria-label="Biểu đồ minh họa tăng trưởng trong 6 tháng">
            <svg viewBox="0 0 720 250" preserveAspectRatio="none">
              <defs>
                <linearGradient id="tk-chart-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2874d0" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#2874d0" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g className="tk-grid-lines">
                <line x1="44" y1="24" x2="710" y2="24" />
                <line x1="44" y1="75" x2="710" y2="75" />
                <line x1="44" y1="126" x2="710" y2="126" />
                <line x1="44" y1="177" x2="710" y2="177" />
                <line x1="44" y1="228" x2="710" y2="228" />
              </g>
              <g className="tk-axis-labels">
                <text x="0" y="29">1.2k</text>
                <text x="10" y="80">900</text>
                <text x="10" y="131">600</text>
                <text x="10" y="182">300</text>
                <text x="24" y="233">0</text>
              </g>
              <path
                className="tk-area-listings"
                d="M44 174 C105 167 130 153 177 157 S266 126 310 133 S398 100 443 108 S531 73 576 83 S663 48 710 43 L710 228 L44 228 Z"
              />
              <path
                className="tk-line-listings"
                d="M44 174 C105 167 130 153 177 157 S266 126 310 133 S398 100 443 108 S531 73 576 83 S663 48 710 43"
              />
              <path
                className="tk-line-appointments"
                d="M44 205 C105 201 131 188 177 192 S266 171 310 177 S398 151 443 159 S531 130 576 137 S663 111 710 115"
              />
              <g className="tk-chart-months">
                <text x="44" y="247">Tháng 1</text>
                <text x="177" y="247">Tháng 2</text>
                <text x="310" y="247">Tháng 3</text>
                <text x="443" y="247">Tháng 4</text>
                <text x="576" y="247">Tháng 5</text>
                <text x="710" y="247" textAnchor="end">Tháng 6</text>
              </g>
            </svg>
          </div>
        </article>

        <article className="tk-card tk-status-card">
          <div className="tk-section-heading">
            <div>
              <h2>Trạng thái tin đăng</h2>
              <p>Phân loại tin đăng trên hệ thống</p>
            </div>
          </div>
          <div className="tk-status-total">
            <strong>3.842</strong>
            <span>tin đăng</span>
          </div>
          <div className="tk-status-list">
            {listingStatuses.map((status) => (
              <div className="tk-status-item" key={status.label}>
                <div className="tk-status-copy">
                  <span><i className={`tk-status-dot ${status.color}`} />{status.label}</span>
                  <strong>{status.count}</strong>
                </div>
                <div
                  className="tk-progress"
                  role="progressbar"
                  aria-label={status.label}
                  aria-valuenow={status.percent}
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <span
                    className={status.color}
                    style={{ width: `${status.percent}%` }}
                  />
                </div>
                <small>{status.percent}%</small>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="tk-lower-grid">
        <article className="tk-card tk-areas-card">
          <div className="tk-section-heading">
            <div>
              <h2>Khu vực có nhiều tin đăng</h2>
              <p>Phân bố tin đăng theo khu vực</p>
            </div>
            <i className="fa-solid fa-location-dot tk-heading-icon" aria-hidden="true" />
          </div>
          <div className="tk-area-list">
            {areas.map((area, index) => (
              <div className="tk-area-item" key={area.name}>
                <div className="tk-area-copy">
                  <span className="tk-area-rank">{index + 1}</span>
                  <span className="tk-area-name">{area.name}</span>
                  <strong>{area.listings}</strong>
                </div>
                <div className="tk-progress">
                  <span style={{ width: `${area.percent}%` }} />
                </div>
                <small>{area.percent}%</small>
              </div>
            ))}
          </div>
        </article>

        <article className="tk-card tk-activity-card">
          <div className="tk-section-heading">
            <div>
              <h2>Hoạt động gần đây</h2>
              <p>Một số cập nhật quản trị mới nhất</p>
            </div>
          </div>
          <div className="tk-activity-list">
            {activities.map((activity) => (
              <div className="tk-activity-item" key={activity.action}>
                <span className={`tk-activity-icon ${activity.statusColor}`} aria-hidden="true">
                  <i className={`fa-solid ${activity.icon}`} />
                </span>
                <div className="tk-activity-copy">
                  <strong>{activity.action}</strong>
                  <span>{activity.subject}</span>
                  <small>{activity.time}</small>
                </div>
                <span className={`tk-activity-status ${activity.statusColor}`}>
                  {activity.status}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

export default ThongKe;
