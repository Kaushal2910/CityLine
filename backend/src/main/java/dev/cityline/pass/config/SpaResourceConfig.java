package dev.cityline.pass.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Serves the built React application from the same origin as the API, so a single
 * deployment (one container, one URL) can host both.
 *
 * <p>The resource resolver falls back to {@code index.html} for client-side routes such as
 * {@code /passes/1}, otherwise a refresh on any deep link would return a 404. API paths are
 * excluded so a mistyped endpoint still returns JSON instead of the SPA shell.
 *
 * <p>During development the front end is served by Vite and this handler simply finds no
 * {@code static/} resources, which is harmless.
 */
@Configuration
public class SpaResourceConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        if (resourcePath.startsWith("api/") || resourcePath.startsWith("actuator/")) {
                            return null;
                        }
                        if (!resourcePath.isEmpty() && !resourcePath.endsWith("/")) {
                            Resource requested = location.createRelative(resourcePath);
                            if (requested.exists() && requested.isReadable()) {
                                return requested;
                            }
                            // A missing asset should stay a 404 rather than return HTML with the
                            // wrong content type; only extension-less paths are treated as routes.
                            String lastSegment = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
                            if (lastSegment.contains(".")) {
                                return null;
                            }
                        }
                        Resource index = new ClassPathResource("static/index.html");
                        return index.exists() ? index : null;
                    }
                });
    }
}
