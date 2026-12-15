/* Cấu hình công khai. Không đặt mật khẩu, token hoặc API key ở đây. */
window.EVANS_SETTINGS = Object.freeze({
  counter: {
    // Dán URL Worker thật sau khi triển khai theo docs/THIET-LAP-BO-DEM.md.
    // Ví dụ cấu trúc: https://TEN-WORKER.TAI-KHOAN.workers.dev/visits
    // Để trống: không gửi request và footer hiển thị “Chưa kết nối”.
    endpoint: "",
  },
});
