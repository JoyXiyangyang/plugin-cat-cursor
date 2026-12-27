package local.halo.catcursor;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.thymeleaf.context.Contexts;
import org.thymeleaf.context.ITemplateContext;
import org.thymeleaf.model.AttributeValueQuotes;
import org.thymeleaf.model.IModel;
import org.thymeleaf.processor.element.IElementModelStructureHandler;
import reactor.core.publisher.Mono;
import run.halo.app.plugin.PluginContext;
import run.halo.app.plugin.ReactiveSettingFetcher;
import run.halo.app.theme.dialect.TemplateHeadProcessor;

@Component
public class CursorHeadProcessor implements TemplateHeadProcessor {
    private static final Logger log = LoggerFactory.getLogger(CursorHeadProcessor.class);
    private final ReactiveSettingFetcher settings;
    private final String version;

    public CursorHeadProcessor(ReactiveSettingFetcher settings, PluginContext context) {
        this.settings = settings;
        this.version = context.getVersion();
    }

    @Override
    public Mono<Void> process(ITemplateContext context, IModel model, IElementModelStructureHandler handler) {
        if (!Contexts.isWebContext(context)) return Mono.empty();
        var path = Contexts.getWebExchange(context).getRequest().getPathWithinApplication();
        return settings.getSettingValues()
                .defaultIfEmpty(Map.of())
                .map(CursorSettings::new)
                .filter(config -> config.matches(path))
                .doOnNext(config -> {
                    var factory = context.getModelFactory();
                    model.add(factory.createOpenElementTag(
                            "script", config.attributes(version), AttributeValueQuotes.DOUBLE, false));
                    model.add(factory.createCloseElementTag("script"));
                })
                .onErrorResume(error -> {
                    log.warn("Skipping CatCursor for this page", error);
                    return Mono.empty();
                })
                .then();
    }
}
