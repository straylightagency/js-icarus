import {filter} from "@straylightagency/utils/object";
import {addEventListeners} from "@straylightagency/utils/dom";

const cache = new Map;

const pendingRequests = new Map;

const hooks = new Map([
    ['beforeReplace', async () => {}],
    ['replace', async ({ wrapper, content }) => wrapper.innerHTML = content],
    ['afterReplace', async () => {}],
]);

const transitions = new Map([
    ['default', {
        onLeave: async () => {},
        onEnter: async () => {},
    }],
]);

const links = new Set;
const linksListeners = new Map;

const parser = new DOMParser;

const defaultOptions = {
    prefetch: true,
    ignoreClasses: [],
    maxCacheSize: -1,
    debug: false,
};

let currentWrapper;
let currentOptions = {};
let popping = false;
let running = false;
let registered = false;
let currentUrl = new URL( window.location.href );
let fetchCallback = async (url) => {
    const response = await fetch( url );
    const html = await response.text();

    return parser.parseFromString( html, "text/html");
}

/**
 *
 * @param {Object} options
 */
export function registerIcarus(options = {}) {
    if ( registered ) {
        return;
    }

    configureIcarus( options );

    if ( currentOptions.prefetch ) {
        setCache( currentUrl.href, document.cloneNode(true) );
    }

    history.scrollRestoration = 'manual';
    window.addEventListener("popstate", handleHistoryChange );

    registered = true;
}

/**
 *
 * @param {Object} options
 */
export function configureIcarus(options = {}) {
    currentOptions = {
        ...defaultOptions,
        ...filter( options, value => value !== undefined ),
    };

    if ( currentOptions.wrapper ) {
        setWrapper( currentOptions.wrapper );
    }

    if ( currentOptions.fetchCallback ) {
        registerFetchClient( currentOptions.fetchCallback );
    }

    if ( currentOptions.prefetch === false ) {
        clearCache();
    }
}

/**
 * @param {String} name
 * @param {Function} callback
 */
export function registerHook(name, callback) {
    if ( ! hooks.has( name ) ) {
        console.error(`ERROR: Unknown hook '${name}'`);
        return;
    }

    hooks.set(name, callback);
}

/**
 * @param {String} name
 * @param {Object} callbacks
 */
export function registerTransition(name, callbacks = {}) {
    transitions.set(name, {
        ...transitions.get('default'),
        ...callbacks,
    });
}

/**
 * @param {Function} callback
 */
export function registerFetchClient(callback) {
    fetchCallback = callback;
}

/**
 * @param {HTMLElement} linkElement
 */
export function addLink(linkElement) {
    const listeners = addEventListeners( linkElement, {
        click: handleClick,
        mouseover: handleMouseover,
    });

    links.add( linkElement );
    linksListeners.set( linkElement, listeners );
}

/**
 *
 * @param {HTMLElement} linkElement

 */
export function removeLink(linkElement) {
    const listeners = linksListeners.get( linkElement );
    listeners.click();
    listeners.mouseover();

    linksListeners.delete( linkElement );
    links.delete( linkElement );
}

/**
 *
 * @param {HTMLElement} wrapperElement

 */
export function setWrapper(wrapperElement) {
    currentWrapper = wrapperElement;
}

/**
 * @return {void}
 */
export function clearCache() {
    cache.clear();
}

/**
 *
 * @param {Location|URL|String} newLocation
 * @param {String} transition_name
 * @param {String} trigger
 * @param {Object} state
 */
export async function navigate(newLocation, transition_name = 'default', trigger = 'script', state = {}) {
    const destination = ( typeof newLocation === 'string' ) ? new URL( newLocation, currentUrl ) : newLocation;

    try {
        if ( currentUrl.origin !== destination.origin ) {
            window.location.href = destination.href;
            return;
        }

        if ( running || trigger !== 'popstate' && currentUrl.href === destination.href ) {
            return;
        }

        const transition = transitions.get(transition_name);

        if ( ! transition ) {
            console.error(`ERROR: Unknown transition with name '${transition_name}'`);
            transition_name = 'default';
        }

        const link = state?.link;

        const { onLeave, onEnter } = transitions.get(transition_name);

        running = true;
        currentUrl = destination;

        if ( onLeave ) {
            await onLeave( { link, links, wrapper: currentWrapper, destination, } );
        }

        if ( ! popping ) {
            history.pushState({
                transition: transition_name,
                scrollX: window.scrollX,
                scrollY: window.scrollY,
            }, "", destination );
        }

        const html = await internalFetchContent( destination, trigger );

        const currentClasses = Array.from(document.body.classList);
        const newClasses = Array.from(html.body.classList);

        const classesToRemove = currentClasses.filter(
            x => !newClasses.includes(x) && !currentOptions.ignoreClasses.includes(x)
        );

        const classesToAdd = newClasses.filter(
            x => !currentClasses.includes(x) && !currentOptions.ignoreClasses.includes(x)
        );

        classesToRemove.forEach(item => document.body.classList.remove(item));
        classesToAdd.forEach(item => document.body.classList.add(item));

        document.title = html.querySelector('title')?.textContent ?? document.title;

        const content = html.querySelector( generateQuerySelector( currentWrapper ) ).innerHTML;

        await hooks.get('beforeReplace')( { link, links, wrapper: currentWrapper, destination, content } );

        await hooks.get('replace')( { link, links, wrapper: currentWrapper, destination, content } );

        await hooks.get('afterReplace')( { link, links, wrapper: currentWrapper, destination, content } );

        if ( onEnter ) {
            await onEnter( { link, links, wrapper: currentWrapper, destination, } );
        }
    } catch (e) {
        if ( ! currentOptions.debug ) {
            window.location = destination.href;
        }

        console.error(`ERROR: CANNOT TRANSITIONING TO '${destination.href}' :`, e );
    } finally {
        running = false;
    }
}

/**
 *
 * @param {PopStateEvent} event
 * @return {Promise<void>}
 */
export async function handleHistoryChange(event) {
    popping = true;

    await navigate( window.location.href, event.state?.transition ?? 'default', 'popstate', event.state );

    setTimeout( () => {
        window.scrollTo( {
            left: event.state?.scrollX ?? 0,
            top: event.state?.scrollY ?? 0,
            behavior: 'instant'
        } );
    } );

    popping = false;
}

/**
 *
 * @param {MouseEvent} event
 * @return {Promise<void>}
 */
export async function handleMouseover(event) {
    const link = event.currentTarget;

    const prefetch = ! link.hasAttribute('prefetch') || link.getAttribute('prefetch') === 'true';

    await internalFetchContent( new URL( link.href, window.location.origin ), 'mouseover', prefetch );
}

/**
 *
 * @param {MouseEvent} event
 * @return {Promise<void>}
 */
export async function handleClick(event) {
    if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return;
    }

    const link = event.currentTarget;

    if (
        link.target === '_blank' ||
        link.hasAttribute('download')
    ) {
        return;
    }

    event.preventDefault();

    const transition = link.hasAttribute('data-transition') ? link.getAttribute('data-transition') : 'default';

    await navigate( new URL( link.href, window.location.origin ), transition, 'click', { link, transition } );
}

/**
 * @return {HTMLElement}
 */
export function wrapper() {
    return currentWrapper;
}

/**
 * @return {module:url.URL | URL}
 */
export function url() {
    return currentUrl;
}

/**
 * @return {Object}
 */
export function options() {
    return currentOptions;
}

/**
 * @return {Boolean}
 */
export function isPopping() {
    return popping;
}

/**
 * @return {Boolean}
 */
export function isRunning() {
    return running;
}

/**
 * @return {Boolean}
 */
export function isFetching() {
    return pendingRequests.size > 0;
}

/**
 * @return {Boolean}
 */
export function isRegistered() {
    return registered;
}

/**
 * @param {HTMLElement} el
 * @return {String}
 */
function generateQuerySelector(el) {
    if ( el.tagName.toLowerCase() === 'body' ) return 'body';

    return el.id ? '#' + el.getAttribute( 'id' ) : el.tagName;
}

/**
 * @param {String} key
 * @param {any} content
 */
function setCache(key, content) {
    const maxCacheSize = currentOptions.maxCacheSize;

    if ( maxCacheSize === 0 ) {
        return;
    }

    if (
        maxCacheSize > 0 &&
        !cache.has(key) &&
        cache.size >= maxCacheSize
    ) {
        const oldestKey = cache.keys().next().value;

        cache.delete(oldestKey);
    }

    cache.set(key, content);
}

/**
 *
 * @param {Location} newLocation
 * @param {String} trigger
 * @param {Boolean} prefetch
 * @return {Document}
 */
async function internalFetchContent(newLocation, trigger, prefetch = true) {
    prefetch = prefetch && currentOptions.prefetch;

    const isMouseover = trigger === 'mouseover';

    if (
        currentUrl.origin !== newLocation.origin ||
        isMouseover && currentUrl.href === newLocation.href ||
        isMouseover && !prefetch
    ) {
        return;
    }

    if ( prefetch && cache.has( newLocation.href ) ) {
        return ! isMouseover ? cache.get( newLocation.href ) : undefined;
    }

    if ( ! pendingRequests.has( newLocation.href ) ) {
        const request = fetchCallback( newLocation.href );

        pendingRequests.set( newLocation.href, request );

        try {
            const content = await request;

            if ( prefetch ) {
                setCache( newLocation.href, content );
            }

            return ! isMouseover ? content : undefined;
        } finally {
            pendingRequests.delete( newLocation.href );
        }
    }

    const content = await pendingRequests.get(newLocation.href);

    if ( prefetch ) {
        setCache( newLocation.href, content );
    }

    return ! isMouseover ? content : undefined;
}