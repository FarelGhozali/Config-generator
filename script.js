document.addEventListener('alpine:init', () => {
    Alpine.data('configApp', () => ({
        currentPage: 'home',
        configType: 'nginx',
        domain: '',
        port: '80',
        
        get displayDomain() {
            return this.domain.trim() || 'example.com';
        },
        
        get displayPort() {
            return this.port.trim() || '80';
        },

        get generatedConfig() {
            const d = this.displayDomain;
            const p = this.displayPort;

            if (this.configType === 'nginx') {
                return `server {
    listen ${p};
    server_name ${d};
    root /var/www/${d};
    index index.html index.htm;
    location / {
        try_files $uri $uri/ =404;
    }
}`;
            } else if (this.configType === 'apache') {
                return `<VirtualHost *:${p}>
    ServerName ${d}
    DocumentRoot /var/www/${d}
    <Directory /var/www/${d}>
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>`;
            } else if (this.configType === 'caddy') {
                return `${d}:${p} {
    root * /var/www/${d}
    file_server
}`;
            }
            return '';
        },

        get highlightedConfig() {
            let lang = this.configType;
            if (lang === 'caddy') lang = 'nginx'; 

            if (typeof hljs !== 'undefined' && hljs.getLanguage(lang)) {
                return hljs.highlight(this.generatedConfig, { language: lang }).value;
            }
            
            const escapeHtml = (unsafe) => {
                return unsafe
                     .replaceAll('&', '&amp;')
                     .replaceAll('<', '&lt;')
                     .replaceAll('>', '&gt;')
                     .replaceAll('"', '&quot;')
                     .replaceAll("'", '&#039;');
            };
            return escapeHtml(this.generatedConfig);
        },

        downloadConfig() {
            const blob = new Blob([this.generatedConfig], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            let filename = '';
            if (this.configType === 'nginx' || this.configType === 'apache') {
                filename = `${this.displayDomain}.conf`;
            } else if (this.configType === 'caddy') {
                filename = 'Caddyfile';
            }
            
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        },

        copyText: 'Copy',

        copyConfig() {
            navigator.clipboard.writeText(this.generatedConfig).then(() => {
                this.copyText = 'Copied!';
                setTimeout(() => {
                    this.copyText = 'Copy';
                }, 2000);
            }).catch(err => {
                console.error('Failed to copy: ', err);
                this.copyText = 'Error';
                setTimeout(() => {
                    this.copyText = 'Copy';
                }, 2000);
            });
        }
    }));
});
