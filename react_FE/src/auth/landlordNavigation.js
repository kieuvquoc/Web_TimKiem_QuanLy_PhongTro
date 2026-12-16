const LISTING_MANAGEMENT_PATH = "/chu-tro/quan-ly-tin-dang";

export default function navigateToListingManagement(navigate) {
  if (!localStorage.getItem("token")) {
    navigate("/dang-nhap", {
      state: { redirectTo: LISTING_MANAGEMENT_PATH },
    });
    return;
  }

  if (localStorage.getItem("role") !== "CHU_TRO") {
    window.alert("Chức năng đăng tin chỉ dành cho tài khoản chủ trọ.");
    return;
  }

  navigate(LISTING_MANAGEMENT_PATH);
}
