.DEFAULT_GOAL := help
.PHONY: help up up-prod down restart logs ps build clean test

COMPOSE := docker compose
COMPOSE_PROD := docker compose -f docker-compose.yml -f docker-compose.prod.yml

help:
	@echo "Rango Docker Commands:"
	@echo "  make up       - Sobe API (:3001), Site+BKO (:5173) e App PWA (:5174) em modo dev"
	@echo "  make up-prod  - Sobe builds otimizados (Node + Nginx) em modo producao local"
	@echo "  make down     - Para e remove os containers"
	@echo "  make restart  - Reinicia todos os containers com rebuild"
	@echo "  make logs     - Acompanha os logs de todos os servicos"
	@echo "  make ps       - Mostra status dos containers"
	@echo "  make build    - Faz build das imagens Docker"
	@echo "  make test     - Roda typecheck e testes unitarios dentro do container"
	@echo "  make clean    - Derruba containers, volumes e orfaos"

up:
	$(COMPOSE) up -d --build
	@echo ""
	@echo "Rango no ar!"
	@echo "  App PWA : http://localhost:5174"
	@echo "  Site    : http://localhost:5173"
	@echo "  BKO     : http://localhost:5173/bko"
	@echo "  API     : http://localhost:3001/api/health"

up-prod:
	$(COMPOSE_PROD) up -d --build
	@echo ""
	@echo "Rango (producao local Nginx + NestJS) no ar!"
	@echo "  App PWA : http://localhost:5174"
	@echo "  Site    : http://localhost:5173"
	@echo "  BKO     : http://localhost:5173/bko"
	@echo "  API     : http://localhost:3001/api/health"

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) down
	$(COMPOSE) up -d --build

logs:
	$(COMPOSE) logs -f --tail=100

ps:
	$(COMPOSE) ps

build:
	$(COMPOSE) build

clean:
	$(COMPOSE) down -v --remove-orphans

test:
	$(COMPOSE) exec backend sh -c "npm run typecheck && npm test"
