import axios from "axios";

let installed = false;

export function installAccountLockInterceptor() {
  if (installed) return;
  installed = true;

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const response = error.response;
      const requestHasToken = Boolean(
        error.config?.headers?.Authorization || error.config?.headers?.authorization
      );

      if (response?.status === 403 && response.data?.code === "ACCOUNT_LOCKED") {
        sessionStorage.setItem("accountLockReason", response.data.ly_do_khoa || "Không có lý do chi tiết.");
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        if (window.location.pathname !== "/tai-khoan-bi-khoa") {
          window.location.replace("/tai-khoan-bi-khoa");
        }
      } else if (response?.status === 401 && requestHasToken) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        window.location.replace("/dang-nhap");
      }

      return Promise.reject(error);
    }
  );
}
