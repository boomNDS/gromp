import { defineConfig } from "wxt";
export default defineConfig({
  zip: {
    artifactTemplate: "{{name}}-{{versionName}}-{{browser}}{{modeSuffix}}.zip",
  },
  hooks: {
    "build:publicAssets"(wxt, files) {
      files.push({
        absoluteSrc: `${wxt.config.root}/LICENSE`,
        relativeDest: "LICENSE",
      });
    },
  },
  manifest: {
    name: "Gromp",
    permissions: ["storage", "contextMenus"],
    commands: {
      "pick-elements": {
        suggested_key: { default: "Alt+Shift+H" },
        description: "Pick elements to hide on this website",
      },
    },
    action: {
      default_icon: {
        16: "icon/16.png",
        32: "icon/32.png",
        48: "icon/48.png",
        128: "icon/128.png",
      },
      default_title: "Gromp – Hide elements",
    },
  },
});
