# Refinement decisions

1. Express owns authentication, assessments, conversations and the chat response stream. See [session design](0001-auth-and-single-backend.md).
2. Retaining JavaScript with Zod validation keeps the workspace compatible with the original client. A language migration would expand the review surface.
3. Pure matching, ranking and scheduling functions accept explicit inputs. The service owns MongoDB access. Sorting by elapsed minutes preserves sleep preparation across midnight.
4. Safety checks run before optional generation. An unavailable model leaves deterministic assessments usable. Reviewed chunks are selected by current hashes to exclude stale or withdrawn content. Source links come from the corpus. The system withholds unreviewed instructions.
5. Environment configuration selects providers and limits. The approximate seasons in weights.js draw on [Ritucharya](https://www.carakasamhitaonline.com/index.php/Ritucharya). The draft quiz uses general themes from the [Brief Prakriti Inventory study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12780516/). Neither the custom weights nor the prompts have clinical validation. The Indian emergency link uses [ERSS](https://112.gov.in/).
6. Assessment creation, detail and list items share one serializer. History opens the stored result so later changes to rules leave earlier records intact. The chat endpoint uses the AI SDK stream protocol.
