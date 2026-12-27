(() => {
  "use strict";

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const paintClock = () => {
    const time = formatter.format(new Date());
    document.querySelectorAll("[data-local-time]").forEach((node) => {
      node.textContent = time;
    });
  };

  try {
    paintClock();
  } catch (error) {
    console.error("[portfolio:clock] Unable to render local time.", error);
  }

  window.setInterval(() => {
    try {
      paintClock();
    } catch (error) {
      console.error("[portfolio:clock] Unable to update local time.", error);
    }
  }, 1000);
})();
