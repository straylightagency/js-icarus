# @straylightagency/icarus

A lightweight JavaScript page transition library that enables smooth navigation between pages without reloading the entire document.

Icarus intercepts internal navigation, fetches the destination page, replaces a designated content wrapper, and provides lifecycle hooks and custom transitions to control the navigation experience.

It also includes an optional Vue.js integration through `@straylightagency/icarus-vue`.

## Features

- Lightweight page navigation without full page reloads.
- Automatic interception of internal links.
- Prefetching of pages on link hover.
- Configurable page caching with a maximum cache size.
- Request deduplication to avoid redundant network requests.
- Custom transitions with asynchronous leave and enter callbacks.
- Lifecycle hooks to customize the content replacement process.
- Browser history integration, including back and forward navigation.
- Automatic document title and body class synchronization.
- Support for custom fetch implementations.
- Dedicated Vue.js integration with components and directives.

## Table of contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Navigation](#navigation)
- [Custom transitions](#custom-transitions)
- [Lifecycle hooks](#lifecycle-hooks)
- [Custom fetch client](#custom-fetch-client)
- [Vue.js integration](#vuejs-integration)
- [API reference](#api-reference)
- [Contributing](#contributing)
- [License](#license)

## Installation

Install the core package using npm:

```bash
npm install @straylightagency/icarus
```

For Vue.js applications, install the dedicated integration package:

```bash
npm install @straylightagency/icarus-vue
```

The Vue integration requires Vue 3 as a peer dependency.

## Quick start

Icarus works by intercepting links and replacing the content of a designated wrapper element.

First, define a wrapper in your HTML:

```html
<body>
    <header>
        <a href="/">Home</a>
        <a href="/about">About</a>
    </header>

    <main id="page-content">
        <!-- Page content -->
    </main>
</body>
```

Then initialize Icarus:

```js
import {registerIcarus, setWrapper, addLink} from '@straylightagency/icarus';

// Define the element whose content will be replaced
setWrapper(document.querySelector('#page-content'));

// Initialize Icarus
registerIcarus();

// Register links
document.querySelectorAll('a').forEach(addLink);
```

Icarus will now intercept registered links and navigate between pages without reloading the entire document.

When navigating to another page, Icarus fetches its HTML, extracts the matching wrapper, and replaces the current wrapper's content.

Links that open in a new tab, use the `download` attribute, or are activated with modifier keys retain their native browser behavior.

**Note:** The wrapper must exist on both the current page and the destination page. Icarus uses its ID, or its tag name when no ID is available, to locate the corresponding element.

## Configuration

Icarus accepts configuration options through `registerIcarus()` or `configureIcarus()`.

```js
import {registerIcarus} from '@straylightagency/icarus';

registerIcarus({
    prefetch: true,
    ignoreClasses: [],
    maxCacheSize: 10,
    debug: false,
});
```

### Configuration options

| Option | Default | Description |
|---|---|---|
| `prefetch` | `true` | Enables page prefetching when hovering over registered links. |
| `ignoreClasses` | `[]` | Body classes excluded from synchronization during navigation. |
| `maxCacheSize` | `-1` | Maximum number of cached pages. |
| `debug` | `false` | Disables the automatic full-page reload fallback when a transition fails. |

### Page caching

When prefetching is enabled, Icarus fetches pages when the user hovers over registered links.

Fetched pages are stored in an internal cache and reused when the user navigates to them.

The `maxCacheSize` option controls the cache capacity:

- `-1`: unlimited cache size.
- `0`: disables caching.
- A positive number: maximum number of cached pages.

When the cache reaches its capacity, the oldest entry is removed to make room for a new one.

Icarus also deduplicates concurrent requests to the same URL, preventing multiple fetch operations for the same page.

### Updating configuration

Configuration can be updated after initialization:

```js
import {configureIcarus} from '@straylightagency/icarus';

configureIcarus({
    prefetch: false,
    maxCacheSize: 5,
});
```

Calling `configureIcarus()` updates the current configuration. Setting `prefetch` to `false` also clears the existing cache.

## Navigation

The `navigate()` function allows you to trigger navigation programmatically.

```js
import {navigate} from '@straylightagency/icarus';

navigate('/about');
```

It accepts the following parameters:

```js
navigate(url, transition, trigger, state);
```

| Parameter | Default | Description |
|---|---|---|
| `url` | — | Destination URL, as a string or URL object. |
| `transition` | `'default'` | Name of the transition to use. |
| `trigger` | `'script'` | Navigation trigger identifier. |
| `state` | `{}` | Additional navigation state. |

Internal navigation is handled by Icarus. Navigations to another origin are handled through a regular browser navigation.

### Link transitions

You can specify which transition should be used by adding a `data-transition` attribute to a link:

```html
<a href="/about" data-transition="fade">
    About
</a>
```

If no transition is specified, Icarus uses the `default` transition.

### Manual link registration

Links can be registered and unregistered dynamically:

```js
import {addLink, removeLink} from '@straylightagency/icarus';

const link = document.querySelector('#my-link');

addLink(link);

// Later
removeLink(link);
```

Each registered link receives click and mouseover listeners.

You can also disable prefetching for an individual link:

```html
<a href="/about" prefetch="false">
    About
</a>
```

## Custom transitions

Icarus provides a transition system that allows you to define custom animations for page navigation.

Use `registerTransition()` to register a transition:

```js
import {registerTransition} from '@straylightagency/icarus';

registerTransition('fade', {
    onLeave: async ({wrapper}) => {
        await animate(wrapper, {
            opacity: [1, 0],
        });
    },

    onEnter: async ({wrapper}) => {
        await animate(wrapper, {
            opacity: [0, 1],
        });
    },
});
```

The callbacks can be asynchronous, allowing you to wait for animations or other operations to complete before continuing navigation.

Both callbacks receive an object containing:

| Property | Description |
|---|---|
| `link` | The link that triggered the navigation, or `undefined` for programmatic navigation. |
| `links` | A Set containing all currently registered links. |
| `wrapper` | The current content wrapper element. |
| `destination` | The destination URL. |

The `default` transition is registered automatically with empty callbacks.

When registering a custom transition, any callback not provided falls back to the default implementation.

## Lifecycle hooks

Icarus exposes lifecycle hooks to customize the navigation process.

Use `registerHook()` to override a hook:

```js
import {registerHook} from '@straylightagency/icarus';

registerHook('beforeReplace', async ({wrapper}) => {
    console.log('Preparing to replace content', wrapper);
});
```

Three hooks are available:

| Hook | Description |
|---|---|
| `beforeReplace` | Called before the current wrapper content is replaced. |
| `replace` | Responsible for replacing the wrapper content. |
| `afterReplace` | Called after the content has been replaced. |

Each hook receives the following properties:

| Property | Description |
|---|---|
| `link` | The link that triggered the navigation. |
| `links` | A Set containing all registered links. |
| `wrapper` | The current content wrapper element. |
| `destination` | The destination URL. |
| `content` | The HTML content extracted from the destination wrapper. |

The default `replace` hook simply updates the wrapper's `innerHTML`:

```js
registerHook('replace', async ({wrapper, content}) => {
    wrapper.innerHTML = content;
});
```

**Note:** Each hook accepts a single callback. Registering another callback for the same hook replaces the previous one.

## Custom fetch client

By default, Icarus uses the native `fetch()` API to retrieve destination pages and parses the response using `DOMParser`.

You can provide your own fetch implementation using `registerFetchClient()`:

```js
import {registerFetchClient} from '@straylightagency/icarus';

registerFetchClient(async (url) => {
    const response = await fetch(url);
    const html = await response.text();

    return new DOMParser().parseFromString(html, 'text/html');
});
```

The callback must return a parsed HTML `Document`, either synchronously or asynchronously.

You can also provide a custom fetch implementation through the `fetchCallback` configuration option.

## Vue.js integration

For Vue.js applications, Icarus provides a dedicated integration package: `@straylightagency/icarus-vue`.

It exposes Vue-compatible application factories, components, and directives.

### Installation

```bash
npm install @straylightagency/icarus-vue
```

### Quick start

Create your Vue application using the Icarus integration:

```js
import {createApp, IcarusWrapper, IcarusLink} from '@straylightagency/icarus-vue';
import App from './App.vue';

const app = createApp({
    ...App,
    prefetch: true,
    maxCacheSize: 10,
    querySelector: '#icarus-wrapper',
});

app.mount(document.querySelector('#app'));
```

The integration automatically registers the Icarus components and directives, initializes the core library, and manages Vue mounting and unmounting during page transitions.

### Components

Two components are provided:

#### IcarusWrapper

Defines the element whose content will be replaced during navigation.

```vue
<template>
    <icarus-wrapper id="icarus-wrapper">
        <RouterView />
    </icarus-wrapper>
</template>
```

The wrapper is automatically registered with the Icarus core.

#### IcarusLink

Creates a link that is automatically registered with Icarus.

```vue
<template>
    <icarus-link href="/about">
        About
    </icarus-link>
</template>
```

It renders a native anchor element and supports the `data-transition` attribute.

### Directives

The integration also registers two directives:

| Directive | Description |
|---|---|
| `v-icarus-link` | Registers an element as an Icarus navigation link. |
| `v-icarus-wrapper` | Registers an element as the content wrapper. |

Example:

```vue
<template>
    <main v-icarus-wrapper id="icarus-wrapper">
        <a v-icarus-link href="/about">
            About
        </a>
    </main>
</template>
```

### Vue application options

The integration accepts the same Icarus configuration options alongside the Vue root component options.

| Option | Description |
|---|---|
| `prefetch` | Enables or disables page prefetching. |
| `ignoreClasses` | Body classes excluded from synchronization. |
| `maxCacheSize` | Maximum number of cached pages. |
| `debug` | Enables debug behavior. |
| `querySelector` | Selector used to locate the wrapper when restoring the initial HTML. |

The `querySelector` option should identify the wrapper element inside the Vue application's mount container.

### Server-side rendered applications

For applications using server-side rendering, use `createSSRApp()` instead of `createApp()`:

```js
import {createSSRApp} from '@straylightagency/icarus-vue';
import App from './App.vue';

const app = createSSRApp({
    ...App,
    querySelector: '#icarus-wrapper',
});

app.mount(document.querySelector('#app'));
```

Both application factories expose the Vue application methods, including `use()`, `component()`, `directive()`, `provide()`, and `mixin()`, alongside Icarus-specific `mount()` and `unmount()` methods.

## API reference

### Core functions

| Function | Parameters | Description |
|---|---|---|
| `registerIcarus(options?)` | Configuration options. | Initializes Icarus and registers browser history handling. |
| `configureIcarus(options?)` | Configuration options. | Updates the current configuration. |
| `registerTransition(name, callbacks?)` | Transition name and callbacks. | Registers a custom transition. |
| `registerHook(name, callback)` | Hook name and callback. | Registers or replaces a lifecycle hook. |
| `registerFetchClient(callback)` | Fetch callback. | Sets a custom page fetch implementation. |
| `addLink(element)` | HTML element. | Registers a navigation link. |
| `removeLink(element)` | HTML element. | Unregisters a navigation link. |
| `setWrapper(element)` | HTML element. | Sets the content wrapper. |
| `clearCache()` | — | Clears the page cache. |
| `navigate(url, transition?, trigger?, state?)` | Navigation parameters. | Navigates to another page. |

### Event handlers

| Function | Parameters | Description |
|---|---|---|
| `handleClick(event)` | `MouseEvent` | Handles navigation link clicks. |
| `handleMouseover(event)` | `MouseEvent` | Handles link hover and prefetching. |
| `handleHistoryChange(event)` | `PopStateEvent` | Handles browser history navigation. |

These functions are primarily used internally by Icarus, but are also exported for advanced integrations.

### State getters

| Function | Description |
|---|---|
| `wrapper()` | Returns the current wrapper element. |
| `url()` | Returns the current URL. |
| `options()` | Returns the current configuration. |
| `isPopping()` | Indicates whether a browser history navigation is in progress. |
| `isRunning()` | Indicates whether a navigation is in progress. |
| `isFetching()` | Indicates whether one or more page requests are pending. |
| `isRegistered()` | Indicates whether Icarus has been initialized. |

### Vue.js exports

| Export | Description |
|---|---|
| `createApp(rootComponent)` | Creates a Vue application integrated with Icarus. |
| `createSSRApp(rootComponent)` | Creates an SSR-compatible Vue application integrated with Icarus. |
| `IcarusWrapper` | Vue component defining the content wrapper. |
| `IcarusLink` | Vue component defining a navigation link. |

The Vue package also re-exports the core API.

## Contributing

Contributions, bug reports, and feature requests are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test the affected navigation behavior in a browser.
5. Submit a pull request.

Repository: https://github.com/straylightagency/js-icarus

Report issues: https://github.com/straylightagency/js-icarus/issues

## License

`@straylightagency/icarus` is released under the MIT License.

See the [LICENSE](LICENSE) file for details.