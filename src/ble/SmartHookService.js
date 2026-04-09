class SmartHookService {
    constructor(){
        this.stitch_count = 0;
        this.connected = FALSE;
    }

    pause(){
     // user pauses the stitch count updates, must discard any false stitch increments
     // if ble is sending stitch count, a good debug when unpausing is if the local stitch_count - received_count = 0
     // is there a way, in this case, to make sure the stitch count on the esp is updated to match the one here   
    }

    unpause(){

    }

    handleNotif(raw_bytes){
        //handle notification from bluetooth device 
        new_count = this.parseLittleEndian(raw_bytes);
        if (new_count != this.stitch_count){
            this.stitch_count = new_count;
            this.emitUpdate(this.stitch_count); //tells ui to refresh
        }
        
    }

    parseLittleEndian(bytes) {
        // Convert the byte array to a 32-bit int
        return bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24);
    }

    getStitchCount(){
        return this.stitch_count;
    }
}