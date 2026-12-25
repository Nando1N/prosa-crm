---
tags: [decisao, banco]
situacao: aceita, provisória
data: 2026-12-25
---

# 0007 · Um projeto Supabase só, sem banco local por enquanto

**Contexto.** O banco local do Supabase precisa de Docker, que não está instalado na máquina de trabalho. O plano gratuito permite dois projetos ativos, e um deles é o do Trevo, que precisa continuar no ar.

**Alternativas.**
- **Instalar o Docker Desktop:** dá banco local e testes de banco isolados, mas pede WSL e reinício da máquina.
- **Dois projetos novos (teste e publicado):** passaria do limite gratuito, porque o Trevo ocupa um.
- **Um projeto só para o CRM**, usado no desenvolvimento e na publicação.

**Decisão.** Um projeto só, por enquanto. Migrações aplicadas em ordem, sempre conferidas antes. Os testes de banco criam os próprios dados e apagam no fim.

**Consequências.**
- Um erro de migração atinge o app publicado. Por isso cada migração é revisada antes e só adiciona, nunca apaga dados.
- Se o Docker for instalado, esta decisão é substituída por uma nova, com banco local para desenvolvimento.
