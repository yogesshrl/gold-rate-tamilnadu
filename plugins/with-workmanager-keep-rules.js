// Release builds shrink code with R8. The ads SDK brings in WorkManager 2.7 (Room 2.2), which
// creates its database by looking up the generated `WorkDatabase_Impl` class by name. R8 cannot
// see that lookup, so it strips or renames the class and the app crashes on launch with
// "Failed to create an instance of androidx.work.impl.WorkDatabase". These rules keep it.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARKER = '# Added by plugins/with-workmanager-keep-rules.js';
const RULES = `
${MARKER}
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.** { *; }
-dontwarn androidx.work.**
`;

module.exports = function withWorkManagerKeepRules(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const contents = fs.readFileSync(file, 'utf8');
      if (!contents.includes(MARKER)) fs.writeFileSync(file, contents + RULES);
      return mod;
    },
  ]);
};
