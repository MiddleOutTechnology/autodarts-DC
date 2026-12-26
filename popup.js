const input = document.getElementById("board"), out = document.getElementById("out");
chrome.storage.local.get({ board: "http://127.0.0.1:3180" }).then((s) => { input.value = s.board; });

document.getElementById("save").addEventListener("click", async () => {
  let url;
  try {
    url = new URL(/^https?:\/\//.test(input.value.trim()) ? input.value.trim() : "http://" + input.value.trim());
    if (url.protocol !== "http:") throw 0;
  } catch { out.textContent = "Use an address like http://192.168.1.50:3180"; return; }
  const origin = `http://${url.hostname}/*`;
  if (!(await chrome.permissions.request({ origins: [origin] }))) { out.textContent = "Chrome needs your OK to read that address."; return; }
  await chrome.storage.local.set({ board: url.origin });
  input.value = url.origin;
  out.textContent = "Testing…";
  const r = await chrome.runtime.sendMessage({ type: "read-board" });
  out.textContent = r.ok ? `Connected. Board status: ${r.state.status ?? "unknown"}` : r.error;
});
