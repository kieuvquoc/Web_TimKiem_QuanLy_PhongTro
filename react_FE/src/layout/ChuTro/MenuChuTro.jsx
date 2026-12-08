import { NavLink } from 'react-router-dom';

export default function Menu() {
  return (
    <ul className="nav nav-tabs border-bottom-0 gap-3 py-1 justify-content-center">
      <li className="nav-item">
        <NavLink to="/chu-tro/quan-ly-phong-tro" className={({ isActive }) => `nav-link border-0 fw-semibold px-3 py-2 rounded-3 text-secondary ${isActive ? 'bg-light text-primary' : 'hover-bg-light'}`}>
          <i className="fa-solid fa-list-check me-2"></i>Quản lý phòng trọ
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink to="/chu-tro/dang-tin-phong-tro" className={({ isActive }) => `nav-link border-0 fw-semibold px-3 py-2 rounded-3 text-secondary ${isActive ? 'bg-light text-primary' : 'hover-bg-light'}`}>
          <i className="fa-solid fa-file-signature me-2"></i>Đăng tin phòng trọ
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink to="/chu-tro/quan-ly-tin-dang" className={({ isActive }) => `nav-link border-0 fw-semibold px-3 py-2 rounded-3 text-secondary ${isActive ? 'bg-light text-primary' : 'hover-bg-light'}`}>
          <i className="fa-solid fa-newspaper me-2"></i>Quản lý tin đăng
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink to="/chu-tro/quan-ly-lich-hen" className={({ isActive }) => `nav-link border-0 fw-semibold px-3 py-2 rounded-3 text-secondary ${isActive ? 'bg-light text-primary' : 'hover-bg-light'}`}>
          <i className="fa-solid fa-calendar-check me-2"></i>Quản lý lịch hẹn
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink to="/chu-tro/thong-bao-va-phan-hoi" className={({ isActive }) => `nav-link border-0 fw-semibold px-3 py-2 rounded-3 text-secondary ${isActive ? 'bg-light text-primary' : 'hover-bg-light'}`}>
          <i className="fa-solid fa-bell me-2"></i>Thông báo &amp; phản hồi
        </NavLink>
      </li>
    </ul>
  );
}