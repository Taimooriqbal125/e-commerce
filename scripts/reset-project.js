#!/usr/bin/env node

/**
 * This script is used to reset the project to a blank state.
 * It deletes or moves the /app, /src and /scripts directories to /example based on user input
 * and creates a new /app directory with an index.jsx and _layout.jsx file.
 * Demo images in /src/assets/images are deleted or moved along with them.
 * You can remove the `reset-project` script from package.json and safely delete this file after running it.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const root = process.cwd();
const oldDirs = ['app', 'src', 'scripts'];
const exampleDir = 'example';
const newAppDir = 'app';
const exampleDirPath = path.join(root, exampleDir);
// Demo images and folders used only by the files in /app
const exampleAssets = [
  'expo-badge.png',
  'expo-badge-white.png',
  'expo-logo.png',
  'logo-glow.png',
  'react-logo.png',
  'react-logo@2x.png',
  'react-logo@3x.png',
  'tutorial-web.png',
  'tabIcons',
];

const indexContent = `import { Text, View, StyleSheet } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Edit app/index.jsx to edit this screen.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
`;

const layoutContent = `import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack />;
}
`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const moveDirectories = async (userInput) => {
  try {
    if (userInput === 'y') {
      // Create the example directory
      await fs.promises.mkdir(path.join(exampleDirPath, 'src/assets/images'), { recursive: true });
      console.log(`[ok] /${exampleDir} directory created.`);
    }

    // Move old directories to the example directory or delete them
    for (const dir of oldDirs) {
      const oldDirPath = path.join(root, dir);
      if (fs.existsSync(oldDirPath)) {
        if (userInput === 'y') {
          const newDirPath = path.join(root, exampleDir, dir);
          await fs.promises.rename(oldDirPath, newDirPath);
          console.log(`[moved] /${dir} -> /${exampleDir}/${dir}`);
        } else {
          await fs.promises.rm(oldDirPath, { recursive: true, force: true });
          console.log(`[deleted] /${dir}`);
        }
      } else {
        console.log(`[skip] /${dir} does not exist`);
      }
    }

    // Move demo assets to the example directory or delete them
    for (const asset of exampleAssets) {
      const assetPath = path.join(root, 'src/assets/images', asset);
      if (fs.existsSync(assetPath)) {
        if (userInput === 'y') {
          const newAssetPath = path.join(exampleDirPath, 'src/assets/images', asset);
          await fs.promises.rename(assetPath, newAssetPath);
          console.log(`[moved] /src/assets/images/${asset} -> /${exampleDir}/src/assets/images/${asset}`);
        } else {
          await fs.promises.rm(assetPath, { recursive: true, force: true });
          console.log(`[deleted] /src/assets/images/${asset}`);
        }
      }
    }

    // Create the new /app directory
    const newAppDirPath = path.join(root, newAppDir);
    await fs.promises.mkdir(newAppDirPath, { recursive: true });
    console.log('\n[ok] New /app directory created.');

    // Create index.jsx
    const indexPath = path.join(newAppDirPath, 'index.jsx');
    await fs.promises.writeFile(indexPath, indexContent);
    console.log('[ok] app/index.jsx created.');

    // Create _layout.jsx
    const layoutPath = path.join(newAppDirPath, '_layout.jsx');
    await fs.promises.writeFile(layoutPath, layoutContent);
    console.log('[ok] app/_layout.jsx created.');

    console.log('\nProject reset complete. Next steps:');
    console.log(
      `1. Run \`npx expo start\` to start a development server.\n2. Edit app/index.jsx to edit the main screen.\n3. Put all your application code in /src, only screens and layout files should be in /app.${
        userInput === 'y'
          ? `\n4. Delete the /${exampleDir} directory when you're done referencing it.`
          : ''
      }`
    );
  } catch (error) {
    console.error(`[error] Error during script execution: ${error.message}`);
  }
};

rl.question(
  'Do you want to move existing files to /example instead of deleting them? (Y/n): ',
  (answer) => {
    const userInput = answer.trim().toLowerCase() || 'y';
    if (userInput === 'y' || userInput === 'n') {
      moveDirectories(userInput).finally(() => rl.close());
    } else {
      console.log("[error] Invalid input. Please enter 'Y' or 'N'.");
      rl.close();
    }
  }
);
