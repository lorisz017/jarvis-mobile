import {AppRegistry} from 'react-native';
import {registerRootComponent} from 'expo';
import App from './App';

// Il compito che tiene vivi i timer di JavaScript mentre la conversazione è
// aperta e l'app sta dietro (vedi setTimerSvegli in JarvisOverlayModule.kt).
// Non fa niente e non finisce mai da sé: lo chiude il codice nativo quando
// la conversazione si chiude. Il nome deve essere lo stesso del Kotlin.
AppRegistry.registerHeadlessTask('JarvisTimerSvegli', () => () => new Promise(() => {}));

registerRootComponent(App);
