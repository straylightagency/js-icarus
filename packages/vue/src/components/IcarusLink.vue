<script setup>
    import {addLink, removeLink} from "@straylightagency/icarus";
    import {onMounted, onBeforeUnmount, useTemplateRef} from "vue";

    const el = useTemplateRef('linkEl');

    onMounted( () => addLink( el.value ) );

    onBeforeUnmount( () => removeLink( el.value ) );
</script>

<template>
    <a ref="linkEl"><slot></slot></a>
</template>