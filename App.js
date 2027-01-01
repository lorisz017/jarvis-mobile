import {StyleSheet} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import Home from './src/screens/Home';

export default function App() {
    return (
        <SafeAreaProvider>
            <SafeAreaView style={pagina.intera}>
                <Home/>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const pagina = StyleSheet.create({intera: {flex: 1}});
