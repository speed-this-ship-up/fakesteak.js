import { initFakesteak } from './index.js';
declare global {
    interface Window {
        fakesteak?: (timeoutSeconds: number) => () => void;
    }
}
export { initFakesteak };
export default initFakesteak;
//# sourceMappingURL=browser.d.ts.map