module.exports = (api) => {
  // The website keeps real `import` statements, so webpack can leave out what nothing uses.
  const isWeb = api.caller((caller) => caller?.name === 'babel-loader');
  return {
    presets: [['module:@react-native/babel-preset', { disableImportExportTransform: isWeb }]],
  };
};
