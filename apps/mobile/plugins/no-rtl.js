const { withAndroidManifest } = require("expo/config-plugins");

// چیدمان اپ را خودمان راست‌به‌چپ کرده‌ایم؛ جلوی برعکس شدن خودکار در گوشی فارسی را می‌گیرد
module.exports = (config) =>
  withAndroidManifest(config, (cfg) => {
    cfg.modResults.manifest.application[0].$["android:supportsRtl"] = "false";
    return cfg;
  });