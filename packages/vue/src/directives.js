import {addLink, removeLink, setWrapper} from "@straylightagency/icarus";

export default {
    'icarus-link' : {
        mounted: el => addLink( el ),
        beforeUnmount: el => removeLink( el )
    },

    'icarus-wrapper' : {
        mounted: el => setWrapper( el ),
    }
};