# my-custom-app — Local CI/CD demo

A minimal project demonstrating a simple Node.js app, Docker image, Terraform configuration (ECR + optional EKS module), and a GitHub Actions CI/CD workflow. It's designed to be testable entirely on your local machine using Docker and LocalStack so you won't need AWS credits.

---

## 🔧 What’s included

- `Dockerfile` — builds a Node 18 image exposing port `3000`
- `app.js`, `server.js` — minimal Express app with `/` and `/health` endpoints
- `test/test.js` — Mocha + Supertest tests
- `package.json` — scripts: `start` and `test`
- `deployment.yaml` — Kubernetes deployment manifest (uses port `3000`)
- `main.tf` — Terraform config with an `aws_ecr_repository` and an optional EKS module
- `.github/workflows/deploy.yml` — GitHub Actions workflow (build, scan, push to ECR, deploy to EKS locally toggle recommended)

---

## Prerequisites

- macOS (instructions assume zsh)
- Docker
- Node.js (optional — Docker can run the app without local Node)
- Terraform (only if you want to run `main.tf` locally)
- AWS CLI (for talking to LocalStack endpoints)
- LocalStack (Docker image) — emulates AWS locally
- `act` (optional) — run GitHub Actions locally
- `kind` / `minikube` / `k3d` (optional) — local Kubernetes for deploying `deployment.yaml`

---

## Local development & tests

1. Install dependencies:
```bash
cd /path/to/project
npm install
```

2. Run tests:
```bash
npm test
```

3. Run the app locally:
```bash
npm start
# then
curl http://localhost:3000/
curl http://localhost:3000/health
```

---

## Build and run with Docker

```bash
docker build -t my-app:dev .
docker run --rm -p 3000:3000 my-app:dev
# visit http://localhost:3000
```

---

## Emulate AWS locally with LocalStack (ECR)

LocalStack runs AWS-compatible endpoints locally so Terraform and AWS CLI can operate without real AWS.

1. Start LocalStack (detached):
```bash
docker run --rm -d --name localstack -p 4566:4566 -p 4510-4559:4510-4559 localstack/localstack
```

2. Export dummy creds:
```bash
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_REGION=us-east-1
```

3. Create an ECR repo in LocalStack and push your image:
```bash
aws --endpoint-url=http://localhost:4566 ecr create-repository --repository-name my-custom-app --region us-east-1

# login
aws --endpoint-url=http://localhost:4566 ecr get-login-password --region us-east-1 \
  | docker login --username AWS --password-stdin 000000000000.dkr.ecr.localhost.localstack.cloud:4566

docker tag my-app:dev 000000000000.dkr.ecr.localhost.localstack.cloud:4566/my-custom-app:dev
docker push 000000000000.dkr.ecr.localhost.localstack.cloud:4566/my-custom-app:dev
```

4. (Optional) Configure Terraform to talk to LocalStack for testing ECR only. Example provider snippet you can use during local tests:
```hcl
provider "aws" {
  region     = "us-east-1"
  access_key = "test"
  secret_key = "test"
  endpoints {
    ecr = "http://localhost:4566"
  }
}

# Make EKS optional via variable
variable "create_eks" { type = bool default = true }
module "eks" { count = var.create_eks ? 1 : 0
  source = "terraform-aws-modules/eks/aws"
  # ...
}
```

Then run:
```bash
terraform init
terraform apply -var="create_eks=false" -auto-approve
```

> Note: LocalStack can emulate ECR and many AWS APIs, but **EKS is not supported** by LocalStack — use `create_eks=false` for local runs or test deploys on a local Kubernetes cluster (see below).

---

## Test GitHub Actions locally with `act`

`act` runs GitHub Actions workflows locally in Docker containers and is useful for validating your `.github/workflows/deploy.yml` without pushing to GitHub.

1. Install `act` (macOS):
```bash
brew install act
```

2. Suggested local workflow adjustments (optional but recommended):

- Add a `SKIP_AWS` env to your job so you can skip AWS-specific steps when running locally:
```yaml
env:
  SKIP_AWS: ${{ secrets.SKIP_AWS }}  # set to 'true' locally
```

- Wrap AWS steps with `if: env.SKIP_AWS != 'true'` so they don't run during local tests unless you explicitly allow them.

3. Run `act` to execute the `build-and-test` job (skip AWS steps by setting `SKIP_AWS=true`):
```bash
act -j build-and-test --privileged \
  -s AWS_ACCESS_KEY_ID=test -s AWS_SECRET_ACCESS_KEY=test -s AWS_REGION=us-east-1 \
  --env GITHUB_SHA=localtest --env SKIP_AWS=true
```

Notes:
- `--privileged` may be required for Docker build steps inside the runner.
- Trivy in your workflow scans an image — ensure the image exists (either pre-build it or move Trivy after build in the workflow).

---

## Test Kubernetes deploy locally

Since LocalStack doesn't emulate EKS, use a local cluster to validate `deployment.yaml`:

1. Create a `kind` cluster:
```bash
brew install kind kubectl
kind create cluster --name cicd
```

2. Build and load the image into kind:
```bash
docker build -t my-app:dev .
kind load docker-image my-app:dev --name cicd
kubectl apply -f deployment.yaml
kubectl get pods,svc
kubectl port-forward svc/<service-name> 8080:3000
```

---

## Troubleshooting tips

- If Trivy step fails in local `act` runs, either pre-build the image referred to in the workflow (`GITHUB_SHA`) or move the Trivy step to after the build step.
- If `act` can't run docker builds, add `--privileged` or use the `--bind` option for container runners as needed.
- If Terraform can't reach LocalStack, ensure `AWS_*` env vars and `--endpoint-url` are used.

---

## Contributing

Feel free to open issues or PRs for improvements — e.g. adding a `local` GitHub Actions workflow that runs only build & test steps, or adding a `Makefile` for convenience.

---

## License

MIT
