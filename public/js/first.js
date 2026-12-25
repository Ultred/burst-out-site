// Says that scripts run, so that things may wait out of sight for their entrance. If the main script never reports in, they show anyway.
(function () {
  var html = document.documentElement;
  html.classList.add("js");
  setTimeout(function () {
    if (!html.classList.contains("ready")) html.classList.remove("js");
  }, 3000);
})();
