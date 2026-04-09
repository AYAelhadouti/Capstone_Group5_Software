import { NativeModules, NativeEventEmitter } from "react-native";
import BleManager from 'react-native-ble-manager';

const BleManagerModule = NativeModules.BleManager;
const bleManagerEmitter = new NativeEventEmitter(BleManagerModule);

const SERVICE_UUID = '3fef7f66-b8a3-4c26-ba26-4aa6442d980b';
const COUNTER_CHARACTERISTIC_UUID = '2807becc-e2e0-464b-aaf4-e6752ec49e79';

class SmartHookService {
    constructor(){
        this.stitch_count = 0;
        this.isPaused = false;
        this.handlerUpdate = false;
        BleManager.start({ showAlert: false })
        .then(() => console.log("BleManager initialized"))
        .catch(err => console.error("BleManager init error:", err));
    }

    pause(){
     // user pauses the stitch count updates, must discard any false stitch increments
     // if ble is sending stitch count, a good debug when unpausing is if the local stitch_count - received_count = 0
     // is there a way, in this case, to make sure the stitch count on the esp is updated to match the one here   
        this.isPaused = true;
        console.log("Smart Hook Serive: crochet count tracking paused");
    }

    async unpause(peripheralId){
        this.isPaused = false;
        //sync hook back to the app's current count
        this.writeCountToDevice(peripheralId, this.stitch_count);
    }

    parseLittleEndian(bytes) {
        // Convert the byte array to a 32-bit int
        const count = (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24));
        return count >>> 0; //>>> 0 ensures its treated as an unsigned int
    }

    setupListeners(onCountUpdate){
        if (this.handlerUpdate) this.handlerUpdate.remove(); //clean up old listeners if any

        this.handlerUpdate = bleManagerEmitter.addListener(
            'BleManagerDidUpdateValueForCharacteristic', 
            ({value}) => {
                if (this.isPaused) return; // ignore stitch updates if paused
                const newCount = this.parseLittleEndian(value);
                if (newCount !== this.stitch_count){
                    this.stitch_count = newCount;
                    onCountUpdate(this.stitch_count);
                }
            }
        );
    }

    async startStreaming(peripheralId){
        try{
            await BleManager.retrieveServices(peripheralId);

            //start notifications for counter characteristic
            await BleManager.startNotification(
                peripheralId, 
                SERVICE_UUID, 
                COUNTER_CHARACTERISTIC_UUID 
            );

            console.log("Notifications started for counter updates");
        } catch (error){
            console.log("Error enabling notifications: ", error);
        }
    }

    async writeCountToDevice(peripheralId, newCount){
        try{
            //convert count into 4-byte array
            const data = [(newCount & 0xFF), (newCount >> 8 & 0xFF),(newCount >> 16 & 0xFF), (newCount >> 24 & 0xFF)];
            await BleManager.write(peripheralId, SERVICE_UUID, COUNTER_CHARACTERISTIC_UUID, data);
            console.log("Count updated on smart hook device: ", newCount);
        } catch(error){
            console.error("Failed to sync count to smart hook device")
        }
    }
    async findAndConnect() {
        // this is optimized to work for ios, might never work on android
        return new Promise((resolve, reject) => {
            // 1. Start scanning for 5 seconds
            // The first argument [] means scan for all services
            BleManager.scan([], 5, true)
                .then(() => console.log("Scanning for Smart_Hook..."))
                .catch(err => reject(err));

            const discoverListener = bleManagerEmitter.addListener(
                'BleManagerDiscoverPeripheral',
                (peripheral) => {
                    // Check if the name matches your firmware
                    if (peripheral.name === 'Smart_Hook' || peripheral.advertising?.localName === 'Smart_Hook') {
                        console.log("Found Smart_Hook! ID:", peripheral.id);
                        
                        BleManager.stopScan();
                        discoverListener.remove();

                        // Connect to the device found
                        BleManager.connect(peripheral.id)
                            .then(() => {
                                this.connected = true;
                                resolve(peripheral.id); // Return the ID so the screen can save it
                            })
                            .catch((err) => reject(err));
                    }
                }
            );

            // Optional: Timeout if not found in 10 seconds
            setTimeout(() => {
                discoverListener.remove();
                reject("Device not found");
            }, 10000);
        });
    }
}

const smartHookService = new SmartHookService();
export default smartHookService;