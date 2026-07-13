async function run() {
  try {
    const res = await fetch('http://localhost:4000/api/debug/verification-dashboard');
    const text = await res.text();
    console.log("RESPONSE:", text);
  } catch (e) {
    console.error(e);
  }
}
run();
