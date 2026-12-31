/***
 * Generated per-screen navigation boundary. It must render inside each screen, because Navigator
 * reads back availability from that screen's navigation and master-detail pane context.
 */
export const GENERATED_SCREEN_NAVIGATION_SOURCE = `/** Give one screen its own back availability and make \`navigator.back\` perform that same back. */
function GeneratedScreenNavigation({ children }: { readonly children: ReactNode }) {
  const { capabilityValues, executeCapability } = useRuntimeRendererConfig();
  const navigatorBack = useNavigatorBack();
  const latestBack = useRef(navigatorBack);
  useLayoutEffect(() => {
    latestBack.current = navigatorBack;
  });
  const router = useRouter();
  // The executor is composed per action, so the latest back ref is never handed out during render.
  const screenExecutor = useMemo<RuntimeCapabilityExecutor | undefined>(
    () =>
      executeCapability === undefined
        ? undefined
        : (args) =>
            createExpoRuntimeNavigationExecutor({
              fallback: executeCapability,
              navigator: manifest.navigator,
              router: {
                ...createExpoRuntimeRouterAdapter(router),
                back: () => latestBack.current.back(),
                canGoBack: () => latestBack.current.canGoBack,
              },
            })(args),
    [executeCapability, router],
  );
  const route = capabilityValues?.['navigator.route'];
  const screenValues = useMemo(
    () => ({
      'navigator.route': Object.assign({}, route, { canGoBack: navigatorBack.canGoBack }),
    }),
    [route, navigatorBack.canGoBack],
  );
  return (
    <RuntimeRendererConfigProvider
      value={{ capabilityValues: screenValues, executeCapability: screenExecutor }}
    >
      {children}
    </RuntimeRendererConfigProvider>
  );
}`;
