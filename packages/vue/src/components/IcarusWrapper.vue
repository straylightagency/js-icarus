<script setup>
    import {setWrapper} from "@straylightagency/icarus";
    import {onMounted, useTemplateRef} from "vue";

    const el = useTemplateRef('wrapperEl');
    onMounted( () => setWrapper( el.value ) );
</script>

<template>
    <div ref="wrapperEl">
        <slot></slot>
    </div>
</template>