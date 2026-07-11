declare module "mathjax" {
  interface MathJaxNode {}

  interface MathJaxAdaptor {
    serializeXML(node: MathJaxNode): string;
  }

  interface MathJaxInstance {
    startup: {
      adaptor: MathJaxAdaptor;
    };
    tex2svgPromise(value: string, options: { display: boolean }): Promise<MathJaxNode>;
  }

  interface MathJaxLoaderConfig {
    load: string[];
  }

  interface MathJaxConfig {
    loader: MathJaxLoaderConfig;
    tex?: Record<string, unknown>;
    output?: Record<string, unknown>;
    svg?: Record<string, unknown>;
  }

  const MathJax: {
    init(config: MathJaxConfig): Promise<MathJaxInstance>;
  };

  export default MathJax;
}
