// Windows limits file paths to 260 characters. react-native-svg's generated C++ objects
// are nested deeply enough inside android/app/.cxx to exceed that, so the native build
// fails. This plugin points the CMake build folder at a short path on Windows builds.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = 'buildStagingDirectory';
const BLOCK = `    // Added by plugins/with-short-native-build-dir.js (Windows path-length limit).
    if (System.getProperty("os.name").toLowerCase().contains("windows")) {
        externalNativeBuild { cmake { buildStagingDirectory = file("C:/gcx") } }
    }
`;

module.exports = function withShortNativeBuildDir(config) {
  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARKER)) {
      mod.modResults.contents = mod.modResults.contents.replace(/^android \{\n/m, (m) => m + BLOCK);
    }
    return mod;
  });
};
