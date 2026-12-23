// Only forward navigation. Old tabs must sign back in on the new origin.
export default {
  fetch(request) {
    const source = new URL(request.url);
    const destination = new URL("https://lahi-skinlab.basalt-gum.workers.dev");
    if (!["GET", "HEAD"].includes(request.method)) {
      return Response.json(
        {
          error:
            "LaHi Skinlab đã đổi địa chỉ. Hãy tải lại trang và đăng nhập lại.",
        },
        { status: 410, headers: { "Cache-Control": "no-store" } },
      );
    }
    destination.pathname = source.pathname;
    destination.search = source.search;
    return Response.redirect(destination.href, 301);
  },
};
