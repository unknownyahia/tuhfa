// First what the page looks like, then everything that takes time.
import './web/app.css';
import './src/typefaces';
import { AppRegistry } from 'react-native';

import App from './App';
import app from './app.json';

AppRegistry.registerComponent(app.name, () => App);

AppRegistry.runApplication(app.name, {
  rootTag: document.getElementById('root'),
});
