from django.conf import settings
from django.conf.urls.static import static
from django.urls import path
from platform_app.admin import site
from platform_app import views as v

urlpatterns = [
    path('', v.home, name='home'), path('projects/', v.projects, name='projects'),
    path('projects/<slug:slug>/', v.project_detail, name='project-detail'),
    path('assistant/', v.assistant_page, name='assistant'), path('contact/', v.contact, name='contact'),
    path('demos/<int:pk>/', v.demo_entry, name='demo-entry'), path('demos/<int:pk>/open/', v.demo_open, name='demo-open'),
    path('admin/', site.urls), path('api/v1/projects/', v.api_projects),
    path('api/v1/configuration/', v.api_configuration),
    path('api/v1/health/', v.api_health, name='api-health'),
    path('api/v1/taxonomies/', v.api_taxonomies, name='api-taxonomies'),
    path('api/v1/content/<slug:slug>/', v.api_content, name='api-content'),
    path('api/v1/projects/<slug:slug>/', v.api_project), path('api/v1/enquiries/', v.api_enquiry),
    path('api/v1/assistant/start/', v.api_conversation), path('api/v1/assistant/message/', v.api_message),
    path('api/v1/assistant/handoff/', v.api_handoff),
    path('api/v1/whatsapp/open/', v.api_whatsapp), path('api/v1/admin/enquiries/', v.api_admin_enquiries),
    path('api/v1/admin/enquiries/<int:pk>/', v.api_admin_enquiry),
    path('sitemap.xml', v.sitemap), path('robots.txt', v.robots),
]
for slug in ['services', 'about', 'faq', 'privacy', 'demo-terms']:
    urlpatterns.append(path(slug + '/', v.content_page, {'slug': slug}, name=slug))
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
