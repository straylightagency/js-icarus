import {createApp as createVueApp, createSSRApp as createVueSSRApp} from "vue";

import {
    registerIcarus,
    configureIcarus,
    registerHook,
    registerTransition,
    registerFetchClient,

    addLink,
    removeLink,
    setWrapper,
    clearCache,
    navigate,
    handleHistoryChange,
    handleMouseover,
    handleClick,

    isPopping,
    isRunning,
    isFetching,
    isRegistered,

    wrapper,
    url,
    options,
} from "@straylightagency/icarus";

import components from "./components/index.js";
import directives from "./directives.js";

/**
 *
 * @param createVueInstance
 * @param rootComponent
 * @return {{mount: function(*): *, unmount: unmountVue, onUnmount: function(*): *, runWithContext: function(*): *, use: function(*, *): *, mixin: function(*): *, component: function(*, *): *, directive: function(*, *): *, provide: function(*, *): *, filter: function(*, *): *}}
 */
function createIcarusApp(createVueInstance, rootComponent) {
    let app;
    let initialHTML;
    let currentContainer;

    const {
        prefetch,
        ignoreClasses,
        maxCacheSize,
        debug,
        querySelector,
        ...vueRootComponent
    } = rootComponent;

    function mountVue() {
        if (app) return app;

        app = createVueInstance(vueRootComponent);

        Object.entries(components).forEach(([key, value]) => app.component(key, value));
        Object.entries(directives).forEach(([key, value]) => app.directive(key, value));

        app.mount(currentContainer);

        return app;
    }

    function initialiseVue(containerEl) {
        currentContainer = containerEl;
        initialHTML = currentContainer.innerHTML;

        return mountVue();
    }

    function unmountVue() {
        if (!app) return;

        app.unmount();
        app = null;

        currentContainer.innerHTML = initialHTML;

        const wrapper = currentContainer.querySelector(querySelector);
        setWrapper(wrapper);
    }

    registerHook('beforeReplace', async () => unmountVue());
    registerHook('afterReplace', async () => mountVue());

    registerIcarus({prefetch, ignoreClasses, maxCacheSize, debug});

    return {
        mount: initialiseVue,
        unmount: unmountVue,
        onUnmount: (cb) => app?.onUnmount(cb),
        runWithContext: (fn) => app?.runWithContext(fn),
        use: (plugin, options) => app?.use(plugin, options),
        mixin: (mixin) => app?.mixin(mixin),
        component: (name, component) => app?.component(name, component),
        directive: (name, directive) => app?.directive(name, directive),
        provide: (key, value) => app?.provide(key, value),
        filter: (name, filter) => app?.filter(name, filter),
    };
}

/**
 *
 * @param rootComponent
 * @return {{mount: (function(*): *), unmount: unmountVue, onUnmount: (function(*): *), runWithContext: (function(*): *), use: (function(*, *): *), mixin: (function(*): *), component: (function(*, *): *), directive: (function(*, *): *), provide: (function(*, *): *), filter: (function(*, *): *)}}
 */
const createApp = rootComponent => createIcarusApp(createVueApp, rootComponent);

/**
 *
 * @param rootComponent
 * @return {{mount: (function(*): *), unmount: unmountVue, onUnmount: (function(*): *), runWithContext: (function(*): *), use: (function(*, *): *), mixin: (function(*): *), component: (function(*, *): *), directive: (function(*, *): *), provide: (function(*, *): *), filter: (function(*, *): *)}}
 */
const createSSRApp = rootComponent => createIcarusApp(createVueSSRApp, rootComponent);

const IcarusWrapper = components['icarus-wrapper'];
const IcarusLink = components['icarus-link'];

export {
    createApp,
    createSSRApp,

    IcarusWrapper,
    IcarusLink,

    registerIcarus,
    configureIcarus,
    registerHook,
    registerTransition,
    registerFetchClient,

    addLink,
    removeLink,
    setWrapper,
    clearCache,
    navigate,
    handleHistoryChange,
    handleMouseover,
    handleClick,

    isPopping,
    isRunning,
    isFetching,
    isRegistered,

    wrapper,
    url,
    options,
};