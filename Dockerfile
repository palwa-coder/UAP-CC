FROM nginx:alpine

# Hapus konfigurasi default bawaan jika perlu, lalu salin file web statis ke direktori nginx
COPY src/ /usr/share/nginx/html/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
